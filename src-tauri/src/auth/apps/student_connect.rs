use super::{AuthResult, Connection, Context, read_body_with_limit};
use scraper::{ElementRef, Html, Selector};
use serde::Serialize;
use tauri::Url;

pub(in crate::auth) const SESSION_EXPIRED: &str =
    "The Kemahasiswaan session expired. Reconnect and try again.";

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SkemProgress {
    credits: Option<f64>,
    ipk: Option<f64>,
    complete: Option<bool>,
}

impl Connection {
    pub(in crate::auth) async fn skem_progress(
        &self,
        context: &Context,
    ) -> AuthResult<SkemProgress> {
        let home = self.skem_page(self.url("/beranda"), context).await?;
        let (mut progress, application) = parse_home(&home, &self.origin);
        if (progress.credits.is_none() || progress.ipk.is_none())
            && let Some(url) = application
        {
            let reply = self.skem_page(url, context).await;
            match reply {
                Ok(body) => {
                    let detail = parse_progress(&Html::parse_document(&body));
                    progress.credits = detail.credits.or(progress.credits);
                    progress.ipk = detail.ipk.or(progress.ipk);
                    progress.complete = detail.complete.or(progress.complete);
                }
                Err(error) if error == SESSION_EXPIRED => return Err(error),
                Err(error) if progress.complete.is_none() => return Err(error),
                Err(_) => {}
            }
        }
        if progress.credits.is_none() && progress.ipk.is_none() && progress.complete.is_none() {
            return Err("SKEM figures are unavailable here. View them in Kemahasiswaan.".into());
        }
        Ok(progress)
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
            "jumlah kredit yang sudah dicapai" | "kredit yang sudah dicapai" | "credits earned" => {
                progress.credits = progress
                    .credits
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
        assert_eq!(progress.ipk, Some(3.2));
        assert_eq!(progress.complete, Some(false));
        assert_eq!(link.unwrap().path(), "/skem/ajuan");
    }
}
