import { invoke, isTauri } from "@tauri-apps/api/core";
import type { Message } from "$lib/i18n/messages";

export type Position = { latitude: number; longitude: number };
export type LocationProblem =
  "denied" | "unavailable" | "timeout" | "unsupported";

const agent = typeof navigator === "undefined" ? "" : navigator.userAgent;
/** Windows gets the exact settings page; other systems a general hint. */
const windows = /Windows/.test(agent);
/**
 * On desktop Linux the app also locates itself from nearby Wi-Fi, through
 * the backend (src-tauri/src/location.rs), because the webview's GeoClue
 * often has no agent to answer it or only an IP guess to give.
 */
export const wifiLookup =
  isTauri() && /Linux/.test(agent) && !/Android/.test(agent);

export const locationMessages: Record<LocationProblem, Message> = {
  denied: windows
    ? "MIA++ is not allowed to use your location. Allow it, and turn on location in Windows Settings › Privacy & security › Location."
    : "MIA++ is not allowed to use your location. Allow it in your system settings, and turn on location.",
  unavailable: windows
    ? "Your location could not be found. Check that location is on in Windows Settings › Privacy & security › Location."
    : "Your location could not be found. Check that location is on in your system settings.",
  timeout: "Finding your location took too long. Try again.",
  unsupported: "This device cannot share its location.",
};

/** A fix this close is a Wi-Fi or GPS reading; nothing better is coming. */
export const preciseMetres = 200;
/** A fix this rough is an IP guess, not where the device is. */
export const approximateMetres = 1_000;
/** How long to look for a fix at all. */
export const searchMs = 18_000;
/**
 * Once there is a fix, how long a better one may take to arrive. GeoClue's
 * Wi-Fi fix came 5 s after its IP guess on a campus machine.
 */
export const settleMs = 10_000;

export type Fix = Position & { accuracy: number };
type Outcome =
  | { ok: true; position: Position; approximate: boolean }
  | { ok: false; problem: LocationProblem };

const fromWifi = () => invoke<Fix>("location_from_wifi");

function problem(error: GeolocationPositionError | undefined): LocationProblem {
  if (error?.code === 1) return "denied";
  if (error?.code === 2) return "unavailable";
  return "timeout";
}

/**
 * The device's position, as precise as it gets within a few seconds.
 *
 * The first reading is not always the best: on Linux, GeoClue answers with
 * an IP guess (kilometres off) and follows with a Wi-Fi fix seconds later.
 * So positions are watched, the most accurate one is kept, and the search
 * ends at a precise fix, a few seconds after the first fix, or at the limit.
 * If the precise search fails outright, a coarser one (which may be up to a
 * minute old) gets the remaining time, as MIA's own form does.
 *
 * A Wi-Fi source, when there is one, runs alongside and offers its fix
 * like any other reading.
 */
export async function currentPosition(
  geolocation: Geolocation | undefined = typeof navigator === "undefined"
    ? undefined
    : navigator.geolocation,
  wifi: (() => Promise<Fix>) | undefined = wifiLookup ? fromWifi : undefined,
): Promise<Outcome> {
  if (!geolocation && !wifi) return { ok: false, problem: "unsupported" };
  const deadline = Date.now() + searchMs;
  let best: Fix | undefined;
  /** The running watch's reaction to a new best fix. */
  let improved: ((first: boolean) => void) | undefined;

  function offer(fix: Fix) {
    const first = !best;
    if (!best || fix.accuracy < best.accuracy) best = fix;
    improved?.(first);
  }
  const wifiDone = wifi?.().then(
    ({ latitude, longitude, accuracy }) =>
      offer({ latitude, longitude, accuracy }),
    () => {},
  );

  const watch = (geolocation: Geolocation, options: PositionOptions) =>
    new Promise<GeolocationPositionError | undefined>((resolve) => {
      if (best && best.accuracy <= preciseMetres) {
        resolve(undefined);
        return;
      }
      let done = false;
      let id: number | undefined;
      let timer = setTimeout(
        () => finish(),
        Math.max(0, deadline - Date.now()),
      );
      function finish(error?: GeolocationPositionError) {
        if (done) return;
        done = true;
        improved = undefined;
        clearTimeout(timer);
        if (id !== undefined) geolocation.clearWatch(id);
        resolve(error);
      }
      improved = (first) => {
        if (best!.accuracy <= preciseMetres) return finish();
        if (first) {
          clearTimeout(timer);
          timer = setTimeout(
            () => finish(),
            Math.max(0, Math.min(settleMs, deadline - Date.now())),
          );
        }
      };
      id = geolocation.watchPosition(
        ({ coords }) =>
          offer({
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy,
          }),
        // A refusal ends the search; other errors only end it while there
        // is nothing to show, so a later fix can still replace a rough one.
        (error) => {
          if (error.code === 1 || !best) finish(error);
        },
        options,
      );
      if (done) geolocation.clearWatch(id);
    });

  let error: GeolocationPositionError | undefined;
  if (geolocation) {
    error = await watch(geolocation, {
      enableHighAccuracy: true,
      maximumAge: 0,
    });
    if (error?.code === 1 && !wifiDone) return { ok: false, problem: "denied" };
    if (!best && error && error.code !== 1 && Date.now() < deadline)
      error = await watch(geolocation, {
        enableHighAccuracy: false,
        maximumAge: 60_000,
      });
  }
  // The webview gave up first; the Wi-Fi lookup may still answer in time.
  if (!best && wifiDone)
    await Promise.race([
      wifiDone,
      new Promise((resolve) =>
        setTimeout(resolve, Math.max(0, deadline - Date.now())),
      ),
    ]);
  if (best) {
    const { latitude, longitude, accuracy } = best;
    return {
      ok: true,
      position: { latitude, longitude },
      approximate: accuracy > approximateMetres,
    };
  }
  return {
    ok: false,
    problem: geolocation ? problem(error) : "unavailable",
  };
}
