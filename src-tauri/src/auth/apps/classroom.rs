use super::{AuthResult, Connection, Context, read_body_with_limit};
use scraper::Html;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{collections::HashSet, time::SystemTime};
use tauri::Url;

pub(in crate::auth) const SESSION_EXPIRED: &str =
    "The Classroom session expired. Reconnect Classroom and try again.";
const TIMELINE: &str = "core_calendar_get_action_events_by_timesort";
const PAGE_SIZE: usize = 20;
const DAY: u64 = 86_400;
const WIB_OFFSET: u64 = 7 * 3_600;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClassroomTimeline {
    assignments: Vec<Assignment>,
    from: u64,
    through: u64,
    refreshed_at: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Assignment {
    id: u64,
    title: String,
    course: String,
    due_at: u64,
    url: String,
}

#[derive(Deserialize)]
struct CalendarPage {
    events: Vec<CalendarEvent>,
}

#[derive(Deserialize)]
struct CalendarEvent {
    id: u64,
    name: String,
    activityname: Option<String>,
    modulename: Option<String>,
    eventtype: String,
    timestart: u64,
    course: Option<Course>,
    url: String,
}

#[derive(Deserialize)]
struct Course {
    fullname: String,
}

impl Connection {
    pub(super) async fn classroom_ajax(
        &self,
        key: &str,
        method: &str,
        args: Value,
        context: &Context,
    ) -> AuthResult<Value> {
        let mut url = self.url("/lib/ajax/service.php");
        url.query_pairs_mut()
            .append_pair("info", method)
            .append_pair("nosessionupdate", "true")
            .append_pair("sesskey", key);
        let response = self
            .request(
                self.client
                    .post(url)
                    .header("Referer", self.url("/my/").as_str())
                    .header("Accept", "application/json")
                    .json(&json!([{ "index": 0, "methodname": method, "args": args }])),
                context,
            )
            .await?;
        if response.status().is_redirection() || matches!(response.status().as_u16(), 401 | 403) {
            return Err(SESSION_EXPIRED.into());
        }
        if !response.status().is_success() {
            return Err("Classroom is unavailable. Please try again.".into());
        }
        serde_json::from_str(&read_body_with_limit(response, context, 1024 * 1024).await?)
            .map_err(|_| "Classroom returned an invalid response.".into())
    }

    pub(in crate::auth) async fn classroom_timeline(
        &self,
        context: &Context,
    ) -> AuthResult<ClassroomTimeline> {
        let key = self.classroom_key.as_deref().ok_or(SESSION_EXPIRED)?;
        let now = timestamp()?;
        let midnight = ((now + WIB_OFFSET) / DAY * DAY).saturating_sub(WIB_OFFSET);
        let from = midnight.saturating_sub(14 * DAY);
        let through = midnight + 43 * DAY - 1;
        let mut after = 0;
        let mut seen = HashSet::new();
        let mut assignments = Vec::new();
        for _ in 0..25 {
            let reply = self
                .classroom_ajax(
                    key,
                    TIMELINE,
                    json!({
                        "timesortfrom": from,
                        "timesortto": through,
                        "aftereventid": after,
                        "limitnum": PAGE_SIZE,
                        "limittononsuspendedevents": true,
                    }),
                    context,
                )
                .await?;
            let page = calendar_page(reply)?;
            let complete = page.events.len() < PAGE_SIZE;
            for event in page.events {
                after = event.id;
                if !seen.insert(event.id) {
                    return Err("Classroom repeated a page of assignments. Please retry.".into());
                }
                if (from..=through).contains(&event.timestart)
                    && let Some(assignment) = event.assignment(&self.origin)
                {
                    assignments.push(assignment);
                }
            }
            if complete {
                assignments.sort_by_key(|item| (item.due_at, item.id));
                return Ok(ClassroomTimeline {
                    assignments,
                    from,
                    through,
                    refreshed_at: timestamp()?,
                });
            }
        }
        Err(
            "Classroom returned too many timeline entries. Open Classroom to see all assignments."
                .into(),
        )
    }
}

fn timestamp() -> AuthResult<u64> {
    SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map(|elapsed| elapsed.as_secs())
        .map_err(|_| "Check your device clock and retry.".into())
}

fn calendar_page(reply: Value) -> AuthResult<CalendarPage> {
    let result = reply.get(0).unwrap_or(&reply);
    let exception = result.get("exception").unwrap_or(result);
    let error_code = exception.get("errorcode").and_then(Value::as_str);
    if matches!(
        error_code,
        Some("invalidsesskey" | "requireloginerror" | "requirelogin")
    ) {
        return Err(SESSION_EXPIRED.into());
    }
    if result.get("error").and_then(Value::as_bool) != Some(false) {
        return Err("Classroom could not load the assignment timeline. Please retry.".into());
    }
    serde_json::from_value(result.get("data").cloned().unwrap_or(Value::Null))
        .map_err(|_| "Classroom returned an invalid assignment timeline.".into())
}

impl CalendarEvent {
    fn assignment(self, origin: &Url) -> Option<Assignment> {
        if self.modulename.as_deref() != Some("assign") || self.eventtype != "due" {
            return None;
        }
        let url = origin.join(&self.url).ok()?;
        if url.origin() != origin.origin() || url.path() != "/mod/assign/view.php" {
            return None;
        }
        let module_id = url
            .query_pairs()
            .find(|(key, _)| key == "id")?
            .1
            .parse::<u64>()
            .ok()
            .filter(|id| *id > 0)?;
        let mut title = plain_text(self.activityname.as_deref().unwrap_or(&self.name));
        if title.is_empty() {
            title = "Classroom assignment".into();
        }
        let course = self.course.map(|course| plain_text(&course.fullname));
        Some(Assignment {
            id: self.id,
            title,
            course: course
                .filter(|name| !name.is_empty())
                .unwrap_or_else(|| "Classroom".into()),
            due_at: self.timestart,
            url: origin
                .join(&format!("/mod/assign/view.php?id={module_id}"))
                .ok()?
                .into(),
        })
    }
}

fn plain_text(text: &str) -> String {
    Html::parse_fragment(text)
        .root_element()
        .text()
        .collect::<String>()
        .trim()
        .to_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn timeline_only_exposes_assignment_due_dates_and_canonical_links() {
        let origin = Url::parse("https://classroom.its.ac.id/").unwrap();
        let mut page = calendar_page(json!([{"error": false, "data": {"events": [{
            "id": 10, "name": "Submission due", "activityname": "A &amp; B",
            "modulename": "assign", "eventtype": "due", "timestart": 123,
            "course": {"fullname": "Engineering"},
            "url": "https://classroom.its.ac.id/mod/assign/view.php?id=45&unexpected=value"
        }]}}]))
        .ok()
        .unwrap();
        let mut event = page.events.pop().unwrap();
        event.eventtype = "gradingdue".into();
        assert!(event.assignment(&origin).is_none());

        let make_event = |url: &str| {
            serde_json::from_value::<CalendarEvent>(json!({
            "id": 10, "name": "A &amp; B", "modulename": "assign", "eventtype": "due", "timestart": 123,
            "url": url
        })).unwrap()
        };
        assert!(
            make_event("https://example.org/mod/assign/view.php?id=45")
                .assignment(&origin)
                .is_none()
        );
        let assignment = make_event("/mod/assign/view.php?id=45&unexpected=value")
            .assignment(&origin)
            .unwrap();
        assert_eq!(assignment.title, "A & B");
        assert_eq!(
            assignment.url,
            "https://classroom.its.ac.id/mod/assign/view.php?id=45"
        );
        assert_eq!(assignment.due_at, 123);
    }

    #[test]
    fn moodle_login_errors_are_distinct_from_empty_timelines() {
        assert!(
            calendar_page(json!([{"error": true, "exception": {"errorcode": "invalidsesskey"}}]))
                .is_err_and(|error| error == SESSION_EXPIRED)
        );
        assert!(
            calendar_page(json!([{"error": false, "data": {"events": []}}]))
                .is_ok_and(|page| page.events.is_empty())
        );
    }
}
