use super::{AuthResult, Connection, Context, decode_cookie, read_body_with_limit};
use futures_util::{StreamExt, stream};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use std::collections::HashSet;

pub(in crate::auth) const SESSION_EXPIRED: &str =
    "The MIA session expired. Reconnect MIA and try again.";
const PAGE_SIZE: usize = 100;
/// How many per-class attendance requests may be in flight at once.
const STATS_CONCURRENCY: usize = 4;

#[derive(Serialize)]
pub struct MiaDashboard {
    pub(in crate::auth) schedule: Result<Vec<MiaCourse>, String>,
    pub(in crate::auth) progress: Result<Option<AcademicProgress>, String>,
    pub(in crate::auth) history: Result<Vec<StudyTerm>, String>,
    teaching_week: Option<f64>,
}

#[derive(Deserialize, Serialize)]
pub struct StudyTerm {
    #[serde(deserialize_with = "optional_number", default)]
    semester_tempuh: Option<f64>,
    #[serde(deserialize_with = "optional_number", default)]
    ips: Option<f64>,
    #[serde(skip_serializing)]
    semester_id: Option<SemesterId>,
    #[serde(default, skip_serializing)]
    is_created: bool,
    #[serde(skip_serializing)]
    status_mhs: Option<String>,
}

impl StudyTerm {
    fn detail_for_previous(&self, previous: &Self) -> Option<&SemesterId> {
        let (previous_number, number) = previous.semester_tempuh.zip(self.semester_tempuh)?;
        if number - previous_number == 1.0
            && !previous.ips.is_some_and(|ips| ips <= 4.0)
            && previous.status_mhs.as_deref() != Some("C")
            && self.is_created
            && self.status_mhs.as_deref() != Some("C")
        {
            self.semester_id.as_ref()
        } else {
            None
        }
    }
}

#[derive(Deserialize)]
struct StudyPlanDetail {
    #[serde(deserialize_with = "optional_number", default)]
    ips_lalu: Option<f64>,
}

#[derive(Deserialize, Serialize)]
pub struct MiaCourse {
    nama_mk: String,
    kode_mk: String,
    kelas: String,
    jadwal_berulang: Vec<MiaSlot>,
    jadwal_khusus: Vec<MiaSlot>,
}

#[derive(Deserialize, Serialize)]
struct MiaSlot {
    nama_hari_en: Option<String>,
    nama_hari: Option<String>,
    tanggal: Option<String>,
    jam_mulai: Option<String>,
    jam_selesai: Option<String>,
    kode_ruang: Option<String>,
}

#[derive(Deserialize)]
struct Semester {
    id: SemesterId,
    is_aktif: bool,
}

#[derive(Deserialize, Serialize)]
#[serde(untagged)]
enum SemesterId {
    Number(u64),
    Text(String),
}

impl SemesterId {
    fn query_value(&self) -> String {
        match self {
            Self::Number(value) => value.to_string(),
            Self::Text(value) => value.clone(),
        }
    }
}

#[derive(Deserialize, Serialize)]
pub struct AcademicProgress {
    #[serde(deserialize_with = "optional_number", default)]
    ipk: Option<f64>,
    #[serde(deserialize_with = "optional_number", default)]
    sks_lulus: Option<f64>,
    #[serde(deserialize_with = "optional_number", default)]
    sks_tempuh: Option<f64>,
}

fn optional_number<'de, D: serde::Deserializer<'de>>(input: D) -> Result<Option<f64>, D::Error> {
    #[derive(Deserialize)]
    #[serde(untagged)]
    enum Number {
        Number(f64),
        Text(String),
    }
    Ok(Option::<Number>::deserialize(input)?
        .and_then(|value| match value {
            Number::Number(number) => Some(number),
            Number::Text(text) => text.parse().ok(),
        })
        .filter(|number| number.is_finite() && *number >= 0.0))
}

/// A class id that is safe to place in a MIA path segment.
fn valid_class_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 64
        && id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_'))
}

#[derive(Deserialize)]
struct ApiResponse<T> {
    data: T,
}

#[derive(Deserialize)]
struct AttendanceDashboard {
    kuliah: Option<Vec<AttendanceCourse>>,
}

#[derive(Deserialize)]
struct PresensiWeek {
    #[serde(deserialize_with = "optional_number", default)]
    minggu_ke: Option<f64>,
}

#[derive(Deserialize, Serialize)]
pub struct AttendanceCourse {
    id_kelas: SemesterId,
    nama_mk: String,
    nama_kelas: Option<String>,
    is_wajib_presensi: Option<bool>,
}

#[derive(Deserialize, Serialize)]
pub struct AttendanceStats {
    hadir: Option<u32>,
    izin: Option<u32>,
    sakit: Option<u32>,
    alpa: Option<u32>,
}

#[derive(Serialize)]
pub struct Attendance {
    courses: Vec<AttendanceCourse>,
    stats: Option<AttendanceStats>,
    /// Totals for every class, present only when all were requested.
    #[serde(skip_serializing_if = "Option::is_none")]
    all: Option<Vec<ClassStats>>,
}

#[derive(Serialize)]
pub struct ClassStats {
    id_kelas: String,
    stats: Result<AttendanceStats, String>,
}

impl Connection {
    async fn mia_data<T: DeserializeOwned>(
        &self,
        path: &str,
        query: &[(&str, &str)],
        context: &Context,
    ) -> AuthResult<T> {
        let mut request = self
            .client
            .get(self.url(path))
            .query(query)
            .header("Accept", "application/json")
            .header("Referer", self.origin.as_str());
        if let Some(csrf) = self.cookie("CSRF-TOKEN") {
            request = request.header("X-CSRF-TOKEN", decode_cookie(&csrf)?);
        }
        let response = self.request(request, context).await?;
        if response.status().is_redirection() || response.status().as_u16() == 401 {
            return Err(SESSION_EXPIRED.into());
        }
        if !response.status().is_success() {
            return Err("MIA could not load your data. Check access in MIA and try again.".into());
        }
        serde_json::from_str::<ApiResponse<T>>(
            &read_body_with_limit(response, context, 1024 * 1024).await?,
        )
        .map(|response| response.data)
        .map_err(|_| "MIA returned an unexpected response.".into())
    }

    async fn active_semester(&self, context: &Context) -> AuthResult<String> {
        let semesters = self
            .mia_data::<Vec<Semester>>("/api/periode-akademik/semester", &[], context)
            .await?;
        Ok(semesters
            .into_iter()
            .find(|term| term.is_aktif)
            .ok_or("MIA did not identify an active semester.")?
            .id
            .query_value())
    }

    pub(in crate::auth) async fn mia_attendance(
        &self,
        class_id: Option<&str>,
        all_stats: bool,
        context: &Context,
    ) -> AuthResult<Attendance> {
        let semester = self.active_semester(context).await?;
        let courses = self
            .mia_data::<AttendanceDashboard>(
                "/api/presensi/dashboard",
                &[("id_smt", &semester)],
                context,
            )
            .await?
            .kuliah
            .unwrap_or_default();
        let stats = if let Some(id) = class_id {
            if !valid_class_id(id)
                || !courses
                    .iter()
                    .any(|course| course.id_kelas.query_value() == id)
            {
                return Err("This class is not on your current Presensi list.".into());
            }
            Some(
                self.mia_data(&format!("/api/presensi/{id}/stats"), &[], context)
                    .await?,
            )
        } else {
            None
        };
        let all = if all_stats {
            let ids: Vec<String> = courses
                .iter()
                .map(|course| course.id_kelas.query_value())
                .filter(|id| valid_class_id(id))
                .collect();
            let all = stream::iter(ids)
                .map(|id| async move {
                    let stats = self
                        .mia_data(&format!("/api/presensi/{id}/stats"), &[], context)
                        .await;
                    ClassStats {
                        id_kelas: id,
                        stats,
                    }
                })
                .buffered(STATS_CONCURRENCY)
                .collect::<Vec<_>>()
                .await;
            if all
                .iter()
                .any(|item| item.stats.as_ref().is_err_and(|e| e == SESSION_EXPIRED))
            {
                return Err(SESSION_EXPIRED.into());
            }
            Some(all)
        } else {
            None
        };
        Ok(Attendance {
            courses,
            stats,
            all,
        })
    }

    async fn mia_schedule(&self, context: &Context) -> AuthResult<Vec<MiaCourse>> {
        let semester = self.active_semester(context).await?;
        let mut courses = Vec::new();
        let mut seen = HashSet::new();
        for offset in (0..500).step_by(PAGE_SIZE) {
            let page = self
                .mia_data::<Vec<MiaCourse>>(
                    "/api/jadwal-perkuliahan/jadwal-kuliah",
                    &[
                        ("smt_id", &semester),
                        ("mhs_id", "me"),
                        ("offset", &offset.to_string()),
                        ("limit", &PAGE_SIZE.to_string()),
                        ("language", "en"),
                    ],
                    context,
                )
                .await?;
            let complete = page.len() < PAGE_SIZE;
            for course in page {
                if !seen.insert((course.kode_mk.clone(), course.kelas.clone())) {
                    return Err("MIA repeated a page of your timetable. Please try again.".into());
                }
                courses.push(course);
            }
            if complete {
                return Ok(courses);
            }
        }
        Err("MIA returned too many courses. Open MIA to see your full timetable.".into())
    }

    async fn mia_study_history(&self, context: &Context) -> AuthResult<Vec<StudyTerm>> {
        let mut terms = self
            .mia_data::<Vec<StudyTerm>>("/api/frs/rencana-studi", &[], context)
            .await?;
        terms.retain(|term| term.semester_tempuh.is_some());
        terms.sort_by(|a, b| {
            a.semester_tempuh
                .unwrap_or_default()
                .total_cmp(&b.semester_tempuh.unwrap_or_default())
        });

        // The detail for term N+1 reports the IPS for term N.
        let mut remaining_details = 3;
        for index in (1..terms.len()).rev() {
            if remaining_details == 0 {
                break;
            }
            let Some(id) = terms[index].detail_for_previous(&terms[index - 1]) else {
                continue;
            };
            remaining_details -= 1;
            let detail = self
                .mia_data::<StudyPlanDetail>(
                    "/api/frs/mahasiswa/me/rencana-studi/detail",
                    &[("smt_id", &id.query_value())],
                    context,
                )
                .await;
            if let Ok(detail) = detail {
                terms[index - 1].ips = detail.ips_lalu.filter(|ips| *ips <= 4.0);
            }
        }
        terms.retain(|term| term.status_mhs.as_deref() != Some("C"));
        Ok(terms)
    }

    pub(in crate::auth) async fn mia_dashboard(&self, context: &Context) -> MiaDashboard {
        let (schedule, progress, history, week) = tokio::join!(
            self.mia_schedule(context),
            self.mia_data("/api/frs/mahasiswa/me/informasi-terbaru", &[], context),
            self.mia_study_history(context),
            self.mia_data::<PresensiWeek>("/api/presensi/dashboard", &[], context),
        );
        MiaDashboard {
            schedule,
            progress,
            history,
            teaching_week: week.ok().and_then(|data| data.minggu_ke),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn class_ids_must_be_safe_path_segments() {
        assert!(valid_class_id("12345"));
        assert!(valid_class_id("abc-DEF_9"));
        assert!(!valid_class_id(""));
        assert!(!valid_class_id("../stats"));
        assert!(!valid_class_id("1/2"));
        assert!(!valid_class_id("1?x=2"));
        assert!(!valid_class_id(&"9".repeat(65)));
    }

    #[test]
    fn ips_lalu_backfills_only_the_preceding_semester() {
        let previous: StudyTerm =
            serde_json::from_str(r#"{"semester_tempuh":"1","ips":null}"#).unwrap();
        let next: StudyTerm = serde_json::from_str(
            r#"{"semester_tempuh":2,"semester_id":"20252","is_created":true}"#,
        )
        .unwrap();
        let skipped: StudyTerm = serde_json::from_str(
            r#"{"semester_tempuh":3,"semester_id":"20261","is_created":true}"#,
        )
        .unwrap();
        let scored: StudyTerm =
            serde_json::from_str(r#"{"semester_tempuh":1,"ips":"0.00"}"#).unwrap();
        let detail: StudyPlanDetail = serde_json::from_str(r#"{"ips_lalu":"3.58"}"#).unwrap();

        assert_eq!(
            next.detail_for_previous(&previous).unwrap().query_value(),
            "20252"
        );
        assert!(skipped.detail_for_previous(&previous).is_none());
        assert!(next.detail_for_previous(&scored).is_none());
        assert_eq!(detail.ips_lalu, Some(3.58));
    }
}
