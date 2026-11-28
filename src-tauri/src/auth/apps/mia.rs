use super::{AuthResult, Connection, Context, decode_cookie, read_body_with_limit};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use std::collections::HashSet;

pub(in crate::auth) const SESSION_EXPIRED: &str =
    "The MIA session expired. Reconnect MIA and try again.";
const PAGE_SIZE: usize = 100;

#[derive(Serialize)]
pub struct MiaDashboard {
    pub(in crate::auth) schedule: Result<Vec<MiaCourse>, String>,
    pub(in crate::auth) progress: Result<Option<AcademicProgress>, String>,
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

#[derive(Deserialize)]
#[serde(untagged)]
enum SemesterId {
    Number(u64),
    Text(String),
}

impl SemesterId {
    fn query_value(self) -> String {
        match self {
            Self::Number(value) => value.to_string(),
            Self::Text(value) => value,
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

#[derive(Deserialize)]
struct ApiResponse<T> {
    data: T,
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

    async fn mia_schedule(&self, context: &Context) -> AuthResult<Vec<MiaCourse>> {
        let semesters = self
            .mia_data::<Vec<Semester>>("/api/periode-akademik/semester", &[], context)
            .await?;
        let semester = semesters
            .into_iter()
            .find(|term| term.is_aktif)
            .ok_or("MIA did not identify an active semester.")?
            .id
            .query_value();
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

    pub(in crate::auth) async fn mia_dashboard(&self, context: &Context) -> MiaDashboard {
        let (schedule, progress) = tokio::join!(
            self.mia_schedule(context),
            self.mia_data("/api/frs/mahasiswa/me/informasi-terbaru", &[], context),
        );
        MiaDashboard { schedule, progress }
    }
}
