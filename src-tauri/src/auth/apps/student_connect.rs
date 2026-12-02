use super::{AuthResult, Connection, Context, read_body_with_limit};
use scraper::{ElementRef, Html, Selector};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::Url;

pub(in crate::auth) const SESSION_EXPIRED: &str =
    "The Kemahasiswaan session expired. Reconnect and try again.";

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SkemProgress {
    credits: Option<f64>,
    target: Option<f64>,
    ipk: Option<f64>,
    complete: Option<bool>,
    current_semester: Option<u32>,
    semesters: Vec<SkemSemester>,
    application_url: Option<String>,
    /// "Status Kelulusan SKEM Anda": each graduation requirement and
    /// whether it is met, as Kemahasiswaan reports it.
    requirements: Vec<SkemRequirement>,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct SkemRequirement {
    label: String,
    /// Kemahasiswaan's explanation, when it gives one.
    hint: Option<String>,
    met: bool,
}

/// The parts of `skem-statistic` MIA++ uses. Identity fields are ignored.
#[derive(Deserialize)]
struct SkemStatistic {
    status: Option<String>,
    data: Option<SkemStatisticData>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SkemStatisticData {
    #[serde(rename = "status_kelulusan_skem")]
    status_kelulusan_skem: Option<Value>,
    #[serde(default)]
    kumpulan_syarat_kelulusan_skem: serde_json::Map<String, Value>,
    total_kredit_skem_akumulasi: Option<f64>,
    total_kredit_skem_yang_harus_dicapai: Option<f64>,
    ip_skem_akumulasi: Option<f64>,
}

#[derive(Serialize)]
struct SkemSemester {
    semester: u32,
    status: ApplicationStatus,
    credits: Option<f64>,
    ip: Option<f64>,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
enum ApplicationStatus {
    NotStarted,
    Unavailable,
    InReview,
    Approved,
    Returned,
    Incomplete,
    Unknown,
}

impl Connection {
    pub(in crate::auth) async fn skem_progress(
        &self,
        context: &Context,
    ) -> AuthResult<SkemProgress> {
        let home = self.skem_page(self.url("/beranda"), context).await?;
        let (mut progress, application) = parse_home(&home, &self.origin);
        // The home page's status card is filled from this endpoint.
        let statistic = student_id(&home).map(|id| {
            let mut url = self.url("/skem/mahasiswa/skem-statistic");
            url.query_pairs_mut().append_pair("id_mhs", &id);
            url
        });
        progress.application_url = application.as_ref().map(ToString::to_string);
        let (statistic, application) = tokio::try_join!(
            self.skem_optional_page(statistic, context),
            self.skem_optional_page(application, context),
        )?;
        if let Some(body) = statistic {
            apply_statistic(&mut progress, &body);
        }
        if let Some(body) = application {
            let document = Html::parse_document(&body);
            let detail = parse_progress(&document);
            progress.credits = detail.credits.or(progress.credits);
            progress.target = detail.target.or(progress.target);
            progress.ipk = detail.ipk.or(progress.ipk);
            progress.complete = detail.complete.or(progress.complete);
            progress.current_semester = detail.current_semester.or(progress.current_semester);
            progress.semesters = parse_semesters(&document);
        }
        if progress.credits.is_none()
            && progress.ipk.is_none()
            && progress.complete.is_none()
            && progress.semesters.is_empty()
            && progress.requirements.is_empty()
            && progress.application_url.is_none()
        {
            return Err("SKEM figures are unavailable here. View them in Kemahasiswaan.".into());
        }
        Ok(progress)
    }

    async fn skem_optional_page(
        &self,
        url: Option<Url>,
        context: &Context,
    ) -> AuthResult<Option<String>> {
        let Some(url) = url else {
            return Ok(None);
        };
        match self.skem_page(url, context).await {
            Ok(body) => Ok(Some(body)),
            Err(error) if error == SESSION_EXPIRED => Err(error),
            Err(_) => Ok(None),
        }
    }

    async fn skem_page(&self, url: Url, context: &Context) -> AuthResult<String> {
        let response = self.get(url, context).await?;
        if response.status().is_redirection() || response.status().as_u16() == 401 {
            return Err(SESSION_EXPIRED.into());
        }
        if !response.status().is_success() {
            return Err("Kemahasiswaan could not load SKEM. Please try again.".into());
        }
        read_body_with_limit(response, context, 1024 * 1024).await
    }
}

/// The student id the home page passes to its SKEM statistic request.
fn student_id(body: &str) -> Option<String> {
    let marker = "let id_mhs = \"";
    let start = body.find(marker)? + marker.len();
    let id = &body[start..start + body[start..].find('"')?];
    (!id.is_empty() && id.len() <= 64 && id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-'))
        .then(|| id.to_owned())
}

/// Requirements and totals from `skem-statistic`. Labels arrive as HTML
/// with a tooltip; they become plain text plus an optional hint.
fn apply_statistic(progress: &mut SkemProgress, body: &str) {
    let Ok(statistic) = serde_json::from_str::<SkemStatistic>(body) else {
        return;
    };
    if statistic.status.as_deref() != Some("ok") {
        return;
    }
    let Some(data) = statistic.data else {
        return;
    };
    progress.requirements = data
        .kumpulan_syarat_kelulusan_skem
        .iter()
        .filter_map(|(label, met)| {
            let fragment = Html::parse_fragment(label);
            let text = fragment
                .root_element()
                .text()
                .flat_map(str::split_whitespace)
                .collect::<Vec<_>>()
                .join(" ");
            let hint = fragment
                .select(&Selector::parse("[title]").unwrap())
                .find_map(|el| el.value().attr("title"))
                .map(|t| t.trim().to_owned())
                .filter(|t| !t.is_empty());
            (!text.is_empty()).then(|| SkemRequirement {
                label: text,
                hint,
                met: flag(met).unwrap_or(false),
            })
        })
        .collect();
    let passed = data.status_kelulusan_skem.as_ref().and_then(flag);
    progress.complete = progress.complete.or(passed);
    progress.credits = progress.credits.or(data.total_kredit_skem_akumulasi);
    progress.target = progress
        .target
        .or(data.total_kredit_skem_yang_harus_dicapai);
    progress.ipk = progress.ipk.or(data.ip_skem_akumulasi);
}

/// Kemahasiswaan writes yes/no as `true`, `1` or `"1"` depending on the field.
fn flag(value: &Value) -> Option<bool> {
    match value {
        Value::Bool(b) => Some(*b),
        Value::Number(n) => n.as_i64().map(|n| n == 1),
        Value::String(s) => match s.trim().to_lowercase().as_str() {
            "1" | "true" => Some(true),
            "0" | "false" => Some(false),
            _ => None,
        },
        _ => None,
    }
}

fn normalize(element: ElementRef<'_>) -> String {
    element
        .text()
        .flat_map(str::split_whitespace)
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

fn parse_home(body: &str, origin: &Url) -> (SkemProgress, Option<Url>) {
    let document = Html::parse_document(body);
    let links = Selector::parse("a[href]").unwrap();
    let application = document.select(&links).find_map(|link| {
        if !matches!(
            normalize(link).as_str(),
            "ajuan skem" | "skem applications" | "skem application"
        ) {
            return None;
        }
        let url = origin.join(link.attr("href")?).ok()?;
        (url.origin() == origin.origin()
            && url.username().is_empty()
            && url.password().is_none()
            && url.query().is_none()
            && url.fragment().is_none()
            && url.path().to_ascii_lowercase().contains("skem"))
        .then_some(url)
    });
    (parse_progress(&document), application)
}

fn parse_progress(document: &Html) -> SkemProgress {
    let labels = Selector::parse("label, span, p, small, b, strong, div, dt, th, td").unwrap();
    let mut progress = SkemProgress::default();
    for element in document.select(&labels) {
        let text = normalize(element);
        match text.trim_end_matches(':') {
            "semester saat ini" | "current semester" => {
                progress.current_semester = progress.current_semester.or_else(|| {
                    nearby_value(element, &text, |text| {
                        text.parse::<u32>().ok().filter(|n| *n > 0)
                    })
                });
            }
            "jumlah kredit yang sudah dicapai" | "kredit yang sudah dicapai" | "credits earned" => {
                progress.credits = progress
                    .credits
                    .or_else(|| nearby_value(element, &text, skem_number));
            }
            "jumlah kredit yang harus dicapai"
            | "kredit yang harus dicapai"
            | "required credits" => {
                progress.target = progress
                    .target
                    .or_else(|| nearby_value(element, &text, skem_number));
            }
            "ipk skem" | "skem gpa" => {
                progress.ipk = progress.ipk.or_else(|| {
                    nearby_value(element, &text, |text| {
                        skem_number(text).filter(|value| *value <= 4.0)
                    })
                });
            }
            "status kelulusan" | "graduation status" => {
                progress.complete = progress.complete.or_else(|| {
                    nearby_value(element, &text, |value| match value {
                        "belum lulus" | "not yet passed" | "not completed" => Some(false),
                        "lulus" | "passed" | "completed" => Some(true),
                        _ => None,
                    })
                });
            }
            _ => {}
        }
    }
    progress
}

fn semester_number(element: ElementRef<'_>) -> Option<u32> {
    let label = normalize(element);
    label
        .strip_prefix("semester ")?
        .parse()
        .ok()
        .filter(|n| *n > 0)
}

fn parse_semesters(document: &Html) -> Vec<SkemSemester> {
    let headings = Selector::parse(
        "h1, h2, h3, h4, h5, h6, p, span, small, b, strong, div, label, dt, th, td",
    )
    .unwrap();
    let mut semesters = std::collections::BTreeMap::new();
    for heading in document.select(&headings) {
        let Some(semester) = semester_number(heading) else {
            continue;
        };
        let cards: Vec<_> = std::iter::successors(Some(*heading), |node| node.parent())
            .take(6)
            .filter_map(ElementRef::wrap)
            .take_while(|card| {
                !card
                    .select(&headings)
                    .filter_map(semester_number)
                    .any(|other| other != semester)
            })
            .collect();
        let status = cards.iter().find_map(|card| {
            let text = normalize(*card);
            if text.contains("ajuan ini tidak bisa digunakan") {
                Some(ApplicationStatus::Unavailable)
            } else if text.contains("belum dibuat") || text.contains("not yet created") {
                Some(ApplicationStatus::NotStarted)
            } else {
                card.select(&headings)
                    .find_map(|status| match normalize(status).as_str() {
                        "lulus" | "disetujui" | "approved" => Some(ApplicationStatus::Approved),
                        "belum lulus" | "not yet passed" => Some(ApplicationStatus::Incomplete),
                        "ditolak" | "perlu revisi" | "revisi" | "rejected" => {
                            Some(ApplicationStatus::Returned)
                        }
                        "diajukan"
                        | "diproses"
                        | "menunggu persetujuan"
                        | "submitted"
                        | "in review" => Some(ApplicationStatus::InReview),
                        _ => None,
                    })
            }
        });
        let read_number = |label: &str| {
            cards.iter().find_map(|card| {
                card.select(&headings).find_map(|field| {
                    let text = normalize(field);
                    (text.trim_end_matches(':') == label)
                        .then(|| nearby_value(field, &text, skem_number))
                        .flatten()
                })
            })
        };
        let credits = read_number("total produk skem");
        let ip = read_number("ip skem").filter(|value| *value <= 4.0);
        let item = SkemSemester {
            semester,
            status: status.unwrap_or(ApplicationStatus::Unknown),
            credits,
            ip,
        };
        if matches!(item.status, ApplicationStatus::Unknown) {
            semesters.entry(semester).or_insert(item);
        } else {
            semesters.insert(semester, item);
        }
    }
    semesters.into_values().collect()
}

fn nearby_value<T>(
    element: ElementRef<'_>,
    label: &str,
    parse: impl Fn(&str) -> Option<T>,
) -> Option<T> {
    // The label and value can be adjacent or wrapped together in a card.
    for node in std::iter::successors(Some(*element), |node| node.parent()).take(3) {
        if let Some(value) = node
            .next_siblings()
            .find_map(ElementRef::wrap)
            .and_then(|next| parse(&normalize(next)))
        {
            return Some(value);
        }
        if let Some(value) = ElementRef::wrap(node).and_then(|container| {
            normalize(container)
                .strip_prefix(label)
                .and_then(|tail| parse(tail.trim()))
        }) {
            return Some(value);
        }
    }
    None
}

fn skem_number(text: &str) -> Option<f64> {
    let value = text.replace(',', ".").parse::<f64>().ok()?;
    (value.is_finite() && value >= 0.0).then_some(value)
}

#[cfg(test)]
mod tests {

    #[test]
    fn skem_statistic_lists_requirements_as_plain_text() {
        let body = serde_json::json!({
            "status": "ok",
            "data": {
                "nama": "Student", "nrp": "5025",
                "status_kelulusan_skem": 0,
                "totalKreditSkemAkumulasi": 127.02,
                "totalKreditSkemYangHarusDicapai": 100,
                "ipSkemAkumulasi": 3.51,
                "kumpulanSyaratKelulusanSkem": {
                    "<span style='display: inline-flex'>Memiliki minimal 2 buah kegiatan olahraga<i class='fas' title='Portofolio olahraga yang telah diajukan'></i></span>": false,
                    "Total semester minimum 6 semester": true
                }
            }
        })
        .to_string();
        let mut progress = SkemProgress::default();
        apply_statistic(&mut progress, &body);
        assert_eq!(progress.complete, Some(false));
        assert_eq!(progress.credits, Some(127.02));
        assert_eq!(progress.requirements.len(), 2);
        let sport = progress
            .requirements
            .iter()
            .find(|r| r.label.contains("olahraga"))
            .unwrap();
        assert_eq!(sport.label, "Memiliki minimal 2 buah kegiatan olahraga");
        assert_eq!(
            sport.hint.as_deref(),
            Some("Portofolio olahraga yang telah diajukan")
        );
        assert!(!sport.met);
        let mut untouched = SkemProgress::default();
        apply_statistic(&mut untouched, r#"{"status":"error"}"#);
        assert!(untouched.requirements.is_empty());
    }

    #[test]
    fn skem_requirements_keep_their_order_and_any_flag_form() {
        let body = r#"{"status":"ok","data":{"kumpulanSyaratKelulusanSkem":{
            "Zeta lomba": 1, "Alpha seminar": "0", "Mid PKM": "1", "Beta olahraga": true
        }}}"#;
        let mut progress = SkemProgress::default();
        apply_statistic(&mut progress, body);
        let seen: Vec<_> = progress
            .requirements
            .iter()
            .map(|r| (r.label.as_str(), r.met))
            .collect();
        assert_eq!(
            seen,
            [
                ("Zeta lomba", true),
                ("Alpha seminar", false),
                ("Mid PKM", true),
                ("Beta olahraga", true),
            ]
        );
        let mut untouched = SkemProgress::default();
        apply_statistic(&mut untouched, r#"{"status":"error"}"#);
        assert!(untouched.requirements.is_empty());
    }

    #[test]
    fn student_id_is_read_only_when_safe() {
        assert_eq!(
            student_id(r#"<script> let id_mhs = "4C69-AB12"; </script>"#).as_deref(),
            Some("4C69-AB12")
        );
        assert_eq!(student_id(r#"let id_mhs = "../x?y";"#), None);
        assert_eq!(student_id("no id here"), None);
    }

    use super::*;

    #[test]
    fn skem_uses_earned_credits_and_ignores_requirement_thresholds() {
        let origin = Url::parse("https://kemahasiswaan.its.ac.id/").unwrap();
        let (progress, link) = parse_home(
            r#"
            <a href="https://example.org/skem">Ajuan SKEM</a>
            <a href="/skem/ajuan">Ajuan SKEM</a>
            <div><small>Status kelulusan</small><div>Belum lulus</div></div>
            <div><span>Jumlah kredit yang harus dicapai</span><b>100</b></div>
            <div><span>Jumlah kredit yang sudah dicapai</span><b>0</b></div>
            <div><span><small>IPK SKEM</small></span><b>3,20</b></div>
        "#,
            &origin,
        );
        assert_eq!(progress.credits, Some(0.0));
        assert_eq!(progress.target, Some(100.0));
        assert_eq!(progress.ipk, Some(3.2));
        assert_eq!(progress.complete, Some(false));
        assert_eq!(link.unwrap().path(), "/skem/ajuan");
    }

    #[test]
    fn semester_cards_keep_statuses_and_metrics_in_their_own_semester() {
        let document = Html::parse_document(
            r#"
            <div><small>Semester saat ini</small><span>3</span></div>
            <section><div><h3>Semester 1</h3><div>Ajuan ini tidak bisa digunakan.</div></div>
            <div><h3>Semester 2</h3><p>Belum dibuat</p><a>Buat Ajuan</a></div>
            <div><header><h3><span>Semester 3</span></h3><p>Lulus</p></header>
                 <dl><dt>Total Produk SKEM</dt><dd><b>30</b></dd>
                     <dt>IP SKEM</dt><dd><b>2,73</b></dd></dl></div>
            <div><h3>Semester 4</h3><p>Details unavailable</p></div></section>
            "#,
        );
        let semesters = serde_json::to_value(parse_semesters(&document)).unwrap();
        assert_eq!(parse_progress(&document).current_semester, Some(3));
        assert_eq!(semesters[0]["status"], "unavailable");
        assert_eq!(semesters[1]["status"], "not_started");
        assert_eq!(semesters[1]["credits"], serde_json::Value::Null);
        assert_eq!(semesters[2]["status"], "approved");
        assert_eq!(semesters[2]["credits"], 30.0);
        assert_eq!(semesters[2]["ip"], 2.73);
        assert_eq!(semesters[3]["status"], "unknown");
    }
}
