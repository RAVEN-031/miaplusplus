//! Where the device is, from nearby Wi-Fi, for check-in on Linux.
//!
//! On Windows and macOS the webview asks the system's own location service,
//! which works. On Linux it asks GeoClue, which hands a position to an app
//! only through a desktop agent (missing on tiling window managers and on
//! some distributions) and answers first with an IP guess kilometres off.
//! Browsers on Linux do what this module does instead: read the access
//! points NetworkManager has seen and ask a location service where they are.
//! The service is beaconDB, the one GeoClue itself uses.

use serde::Serialize;
use serde_json::{Value, json};

const LOOKUP_URL: &str = "https://api.beacondb.net/v1/geolocate";
/// A lookup on one access point would pin down that one network's owner,
/// so the service asks for at least two.
const MIN_ACCESS_POINTS: usize = 2;
const LOOKUP_ERROR: &str = "Your location could not be found from nearby Wi-Fi.";

#[derive(Debug, Clone, PartialEq)]
pub struct AccessPoint {
    pub mac: String,
    /// NetworkManager's strength, 0–100.
    pub strength: u8,
    pub ssid: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct Fix {
    pub latitude: f64,
    pub longitude: f64,
    /// Radius in metres.
    pub accuracy: f64,
}

/// Networks whose owners opted out of location services (`_nomap`) and
/// invalid/multicast/zero MACs say nothing about where the device is, so they
/// are never sent. Locally administered unicast MACs are kept because
/// enterprise multi-SSID controllers (such as campus Wi-Fi) use them for fixed
/// virtual BSSIDs.
fn valid_mac(mac: &str) -> bool {
    let bytes = mac.as_bytes();
    if bytes.len() != 17 {
        return false;
    }
    for (i, &b) in bytes.iter().enumerate() {
        if i % 3 == 2 {
            if b != b':' {
                return false;
            }
        } else if !b.is_ascii_hexdigit() {
            return false;
        }
    }
    let first = u8::from_str_radix(&mac[0..2], 16).unwrap_or(1);
    first & 0b01 == 0 && !mac.eq_ignore_ascii_case("00:00:00:00:00:00")
}

fn usable(point: &AccessPoint) -> bool {
    valid_mac(&point.mac) && !point.ssid.ends_with("_nomap")
}

/// The request body: access points only, never the IP address.
pub fn request_body(points: &[AccessPoint]) -> Option<Value> {
    let mut by_mac: std::collections::HashMap<String, u8> = std::collections::HashMap::new();
    for point in points.iter().filter(|point| usable(point)) {
        let mac = point.mac.to_ascii_lowercase();
        by_mac
            .entry(mac)
            .and_modify(|strength| *strength = (*strength).max(point.strength))
            .or_insert(point.strength);
    }
    let mut deduped: Vec<(String, u8)> = by_mac.into_iter().collect();
    deduped
        .sort_by(|(mac_a, str_a), (mac_b, str_b)| str_b.cmp(str_a).then_with(|| mac_a.cmp(mac_b)));
    let points: Vec<Value> = deduped
        .into_iter()
        .map(|(mac, strength)| {
            json!({
                "macAddress": mac,
                // NetworkManager's percentage back to an approximate dBm.
                "signalStrength": i32::from(strength) / 2 - 100,
            })
        })
        .collect();
    (points.len() >= MIN_ACCESS_POINTS)
        .then(|| json!({ "considerIp": false, "wifiAccessPoints": points }))
}

pub fn parse_response(body: &Value) -> Result<Fix, String> {
    let latitude = body["location"]["lat"].as_f64();
    let longitude = body["location"]["lng"].as_f64();
    let accuracy = body["accuracy"].as_f64();
    match (latitude, longitude, accuracy) {
        (Some(latitude), Some(longitude), Some(accuracy))
            if (-90.0..=90.0).contains(&latitude)
                && (-180.0..=180.0).contains(&longitude)
                && accuracy.is_finite()
                && accuracy > 0.0 =>
        {
            Ok(Fix {
                latitude,
                longitude,
                accuracy,
            })
        }
        _ => Err(LOOKUP_ERROR.into()),
    }
}

async fn look_up(points: &[AccessPoint]) -> Result<Fix, String> {
    let body = request_body(points).ok_or(LOOKUP_ERROR)?;
    let response = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(12))
        .user_agent(concat!("MIA++/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|_| LOOKUP_ERROR)?
        .post(LOOKUP_URL)
        .json(&body)
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|_| LOOKUP_ERROR)?
        .json::<Value>()
        .await
        .map_err(|_| LOOKUP_ERROR)?;
    parse_response(&response)
}

#[cfg(target_os = "linux")]
mod scan {
    use super::AccessPoint;
    use futures_util::future::join_all;
    use std::collections::HashMap;
    use std::time::Duration;
    use zbus::proxy::{Builder, CacheProperties};
    use zbus::zvariant::{ObjectPath, OwnedObjectPath, Value};
    use zbus::{Connection, Proxy};

    const NM: &str = "org.freedesktop.NetworkManager";
    const NO_WIFI: &str = "This device has no Wi-Fi to locate it with.";
    /// NM_DEVICE_TYPE_WIFI.
    const WIFI: u32 = 2;
    /// A scan older than this is refreshed before it is used.
    const FRESH_MS: i64 = 120_000;

    async fn nm_proxy<'a, P>(
        bus: &Connection,
        path: P,
        interface: &'a str,
    ) -> zbus::Result<Proxy<'a>>
    where
        P: TryInto<ObjectPath<'a>>,
        P::Error: Into<zbus::Error>,
    {
        Builder::<Proxy<'a>>::new(bus)
            .destination(NM)?
            .path(path)?
            .interface(interface)?
            .cache_properties(CacheProperties::No)
            .build()
            .await
    }

    /// Milliseconds since boot (CLOCK_BOOTTIME), the clock NetworkManager
    /// stamps its scans with.
    fn boot_ms() -> i64 {
        let mut now = libc::timespec {
            tv_sec: 0,
            tv_nsec: 0,
        };
        // SAFETY: clock_gettime writes one timespec through a valid pointer.
        unsafe { libc::clock_gettime(libc::CLOCK_BOOTTIME, &mut now) };
        // Both fields are i64 on the 64-bit Linux targets MIA++ ships for.
        now.tv_sec * 1_000 + now.tv_nsec / 1_000_000
    }

    /// Uses the last scan if it is recent (unless forced because cached APs
    /// are insufficient); otherwise asks for a new one and waits up to three
    /// seconds for it. Returns `true` when a scan request was accepted.
    async fn refresh(device: &Proxy<'_>, force: bool) -> bool {
        let last: i64 = device.get_property("LastScan").await.unwrap_or(-1);
        if !force && last >= 0 && boot_ms() - last < FRESH_MS {
            return false;
        }
        let options: HashMap<&str, Value> = HashMap::new();
        if device
            .call_method("RequestScan", &(options,))
            .await
            .is_err()
        {
            return false;
        }
        for _ in 0..12 {
            tokio::time::sleep(Duration::from_millis(250)).await;
            if device.get_property::<i64>("LastScan").await.unwrap_or(last) != last {
                return true;
            }
        }
        true
    }

    async fn read(bus: &Connection, path: OwnedObjectPath) -> zbus::Result<AccessPoint> {
        let point = nm_proxy(bus, path, "org.freedesktop.NetworkManager.AccessPoint").await?;
        let ssid: Vec<u8> = point.get_property("Ssid").await.unwrap_or_default();
        Ok(AccessPoint {
            mac: point.get_property("HwAddress").await?,
            strength: point.get_property("Strength").await?,
            ssid: String::from_utf8_lossy(&ssid).into_owned(),
        })
    }

    async fn read_device_aps(bus: &Connection, wireless: &Proxy<'_>) -> Vec<AccessPoint> {
        let Ok(paths) = wireless
            .call::<_, _, Vec<OwnedObjectPath>>("GetAllAccessPoints", &())
            .await
        else {
            return Vec::new();
        };
        join_all(paths.into_iter().map(|path| read(bus, path)))
            .await
            .into_iter()
            .filter_map(Result::ok)
            .collect()
    }

    pub async fn access_points() -> Result<Vec<AccessPoint>, String> {
        let bus = Connection::system().await.map_err(|_| NO_WIFI)?;
        let manager = nm_proxy(&bus, "/org/freedesktop/NetworkManager", NM)
            .await
            .map_err(|_| NO_WIFI)?;
        let devices: Vec<OwnedObjectPath> =
            manager.call("GetDevices", &()).await.map_err(|_| NO_WIFI)?;
        let mut points = Vec::new();
        for path in devices {
            let device =
                nm_proxy(&bus, path.clone(), "org.freedesktop.NetworkManager.Device").await;
            if !matches!(device, Ok(ref device) if device.get_property::<u32>("DeviceType").await.ok() == Some(WIFI))
            {
                continue;
            }
            let Ok(wireless) =
                nm_proxy(&bus, path, "org.freedesktop.NetworkManager.Device.Wireless").await
            else {
                continue;
            };
            let mut device_points = read_device_aps(&bus, &wireless).await;
            let usable_count = device_points.iter().filter(|p| super::usable(p)).count();
            let force = usable_count < super::MIN_ACCESS_POINTS;
            if refresh(&wireless, force).await {
                let refreshed = read_device_aps(&bus, &wireless).await;
                if !refreshed.is_empty() {
                    device_points = refreshed;
                }
            }
            points.extend(device_points);
        }
        if points.is_empty() {
            Err(NO_WIFI.into())
        } else {
            Ok(points)
        }
    }
}

/// The device's position from nearby Wi-Fi. Linux only; elsewhere the
/// webview's own location service is better, so this declines.
#[tauri::command]
pub async fn location_from_wifi(window: tauri::WebviewWindow) -> Result<Fix, String> {
    crate::auth::authorize(&window)?;
    #[cfg(target_os = "linux")]
    {
        let points = scan::access_points().await?;
        look_up(&points).await
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = look_up;
        Err("Wi-Fi location is only used on Linux.".into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn point(mac: &str, strength: u8, ssid: &str) -> AccessPoint {
        AccessPoint {
            mac: mac.into(),
            strength,
            ssid: ssid.into(),
        }
    }

    #[test]
    fn sends_only_access_points_that_locate_the_device() {
        let body = request_body(&[
            point("E8:10:98:AB:CD:20", 80, "myITS-WiFi"),
            // Duplicate MAC with higher strength should win.
            point("e8:10:98:ab:cd:20", 90, "myITS-WiFi"),
            // Enterprise multi-SSID virtual BSSIDs (locally administered unicast bit set).
            point("EA:D0:F5:E7:3A:7F", 87, "ITS-WIFI-TW2"),
            point("0A:D0:F5:E7:3A:81", 87, "ITS-WIFI-TW2"),
            // Opt-out, multicast, broadcast, zero, and malformed MACs are excluded.
            point("5C:02:14:93:5C:54", 100, "home_nomap"),
            point("01:00:5E:00:00:01", 100, "multicast"),
            point("FF:FF:FF:FF:FF:FF", 100, "broadcast"),
            point("00:00:00:00:00:00", 100, "zero"),
            point("E8-10-98-AB-CD-20", 100, "hyphenated"),
            point("not-a-mac", 50, "x"),
        ])
        .expect("three usable access points");
        assert_eq!(body["considerIp"], false);
        assert_eq!(
            body["wifiAccessPoints"],
            json!([
                { "macAddress": "e8:10:98:ab:cd:20", "signalStrength": -55 },
                { "macAddress": "0a:d0:f5:e7:3a:81", "signalStrength": -57 },
                { "macAddress": "ea:d0:f5:e7:3a:7f", "signalStrength": -57 },
            ])
        );
    }

    #[test]
    fn one_access_point_is_not_enough_to_ask() {
        assert!(request_body(&[point("E8:10:98:AB:CD:20", 80, "myITS-WiFi")]).is_none());
        // Duplicate readings of the same BSSID still count as only one AP.
        assert!(
            request_body(&[
                point("E8:10:98:AB:CD:20", 80, "myITS-WiFi"),
                point("e8:10:98:ab:cd:20", 85, "myITS-WiFi"),
            ])
            .is_none()
        );
    }

    #[cfg(target_os = "linux")]
    #[tokio::test]
    #[ignore]
    async fn live_linux_wifi_location() {
        let start_scan = std::time::Instant::now();
        let points = scan::access_points().await.expect("NetworkManager APs");
        let scan_ms = start_scan.elapsed().as_millis();
        let usable_count = points.iter().filter(|point| usable(point)).count();
        println!(
            "NM scan ({scan_ms} ms): {} total APs, {usable_count} usable",
            points.len()
        );
        let body = request_body(&points).expect("at least two usable APs");
        let sent = body["wifiAccessPoints"].as_array().map_or(0, Vec::len);
        let start_lookup = std::time::Instant::now();
        let fix = look_up(&points).await.expect("beaconDB fix");
        let lookup_ms = start_lookup.elapsed().as_millis();
        println!("beaconDB lookup ({lookup_ms} ms, {sent} APs sent): {fix:?}");
        assert!(fix.accuracy > 0.0);
    }

    #[test]
    fn reads_the_answer_as_the_service_gave_it() {
        // beaconDB's answer for a machine in Teknik Informatika ITS.
        let fix = parse_response(&json!({
            "location": { "lat": -7.279606, "lng": 112.797485 },
            "accuracy": 89
        }))
        .unwrap();
        assert_eq!(
            fix,
            Fix {
                latitude: -7.279606,
                longitude: 112.797485,
                accuracy: 89.0
            }
        );
    }

    #[test]
    fn rejects_answers_that_are_not_a_place() {
        for body in [
            json!({ "error": { "code": 404, "message": "Not found" } }),
            json!({ "location": { "lat": 91.0, "lng": 0.0 }, "accuracy": 10 }),
            json!({ "location": { "lat": 0.0, "lng": 0.0 }, "accuracy": 0 }),
        ] {
            assert!(parse_response(&body).is_err(), "{body}");
        }
    }
}
