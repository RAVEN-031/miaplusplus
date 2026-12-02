use super::{AuthResult, Connection, Context, read_body_with_limit};
use futures_util::{StreamExt, stream};
use scraper::{ElementRef, Html, Node, Selector};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{collections::HashSet, time::SystemTime};
use tauri::Url;

pub(in crate::auth) const SESSION_EXPIRED: &str =
    "The Classroom session expired. Reconnect Classroom and try again.";
const TIMELINE: &str = "core_calendar_get_action_events_by_timesort";
const MONTH: &str = "core_calendar_get_calendar_monthly_view";
const COURSES: &str = "core_course_get_enrolled_courses_by_timeline_classification";
const PAGE_SIZE: usize = 20;
const DAY: u64 = 86_400;
const WIB_OFFSET: u64 = 7 * 3_600;
/// Classroom pages fetched at once, so a refresh never floods the server.
const PAGE_CONCURRENCY: usize = 4;
/// Most assignment pages read for submission status in one refresh.
const STATUS_LIMIT: usize = 40;
/// Most courses checked for announcements in one refresh.
const ANNOUNCEMENT_COURSES: usize = 12;
const POSTS_PER_COURSE: usize = 5;
const PAGE_LIMIT: usize = 2 * 1024 * 1024;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClassroomTimeline {
    deadlines: Vec<Deadline>,
    from: u64,
    through: u64,
    refreshed_at: u64,
    /// False when Classroom's calendar could not be read, so submitted work
    /// may be missing from the list.
    complete: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Deadline {
    id: u64,
    title: String,
    course: String,
    due_at: u64,
    url: String,
    kind: Kind,
    submission: Submission,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
enum Kind {
    Assign,
    Quiz,
    Forum,
    Lesson,
    Workshop,
    Other,
}

impl Kind {
    fn of(module: &str) -> Self {
        match module {
            "assign" => Self::Assign,
            "quiz" => Self::Quiz,
            "forum" => Self::Forum,
            "lesson" => Self::Lesson,
            "workshop" => Self::Workshop,
            _ => Self::Other,
        }
    }
}

/// What Classroom says about the student's own submission. Only
/// assignments have one; other kinds are `NotApplicable`.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
enum Submission {
    Submitted,
    Draft,
    NotSubmitted,
    NothingToSubmit,
    Unknown,
    NotApplicable,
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

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClassroomGrades {
    courses: Vec<CourseGrade>,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct CourseGrade {
    course_id: u64,
    course: String,
    grade: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CourseGradeItems {
    items: Vec<GradeItem>,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct GradeItem {
    name: String,
    /// A category heading or the course total, rather than a graded item.
    group: bool,
    grade: Option<String>,
    range: Option<String>,
    percentage: Option<String>,
    weight: Option<String>,
    feedback: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClassroomAnnouncements {
    posts: Vec<Announcement>,
    courses_checked: usize,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct Announcement {
    id: u64,
    title: String,
    course: String,
    url: String,
    /// ISO 8601 time from the forum page, when it shows one.
    posted_at: Option<String>,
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

    /// One Classroom page as HTML. A redirect means Moodle sent us to sign in.
    async fn classroom_page(&self, path: &str, context: &Context) -> AuthResult<String> {
        let response = self
            .request(
                self.client
                    .get(self.url(path))
                    .header("Referer", self.url("/my/").as_str()),
                context,
            )
            .await?;
        if response.status().is_redirection() || matches!(response.status().as_u16(), 401 | 403) {
            return Err(SESSION_EXPIRED.into());
        }
        if !response.status().is_success() {
            return Err("Classroom is unavailable. Please try again.".into());
        }
        read_body_with_limit(response, context, PAGE_LIMIT).await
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
        let mut seen = HashSet::new();
        let mut deadlines = Vec::new();
        let mut keep = |event: CalendarEvent, deadlines: &mut Vec<Deadline>| {
            if (from..=through).contains(&event.timestart)
                && seen.insert(event.id)
                && let Some(deadline) = event.deadline(&self.origin)
            {
                deadlines.push(deadline);
            }
        };

        // The action timeline: what Moodle still expects the student to do.
        let mut after = 0;
        let mut finished = false;
        let mut repeated = HashSet::new();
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
                if !repeated.insert(event.id) {
                    return Err("Classroom repeated a page of deadlines. Please retry.".into());
                }
                keep(event, &mut deadlines);
            }
            if complete {
                finished = true;
                break;
            }
        }
        if !finished {
            return Err(
                "Classroom returned too many timeline entries. Open Classroom to see all deadlines."
                    .into(),
            );
        }

        // The month calendar also lists work already submitted, which the
        // action timeline hides. It is optional: without it the list is
        // still correct, only possibly missing finished work.
        let mut complete = true;
        for (year, month) in months_between(from, through) {
            match self
                .classroom_ajax(
                    key,
                    MONTH,
                    json!({ "year": year, "month": month, "courseid": 1, "categoryid": 0,
                            "includenavigation": false, "mini": true, "day": 1 }),
                    context,
                )
                .await
                .and_then(month_events)
            {
                Ok(events) => {
                    for event in events {
                        keep(event, &mut deadlines);
                    }
                }
                Err(error) if error == SESSION_EXPIRED => return Err(error),
                Err(_) => complete = false,
            }
        }

        // Submission status, read from each assignment's own page.
        let assignments: Vec<usize> = deadlines
            .iter()
            .enumerate()
            .filter(|(_, item)| item.kind == Kind::Assign)
            .map(|(index, _)| index)
            .take(STATUS_LIMIT)
            .collect();
        let statuses = stream::iter(assignments)
            .map(|index| {
                let path = Url::parse(&deadlines[index].url)
                    .map(|url| format!("{}?{}", url.path(), url.query().unwrap_or("")))
                    .unwrap_or_default();
                async move {
                    let status = match self.classroom_page(&path, context).await {
                        Ok(body) => Ok(submission_status(&body)),
                        Err(error) if error == SESSION_EXPIRED => Err(error),
                        Err(_) => Ok(Submission::Unknown),
                    };
                    (index, status)
                }
            })
            .buffer_unordered(PAGE_CONCURRENCY)
            .collect::<Vec<_>>()
            .await;
        for (index, status) in statuses {
            deadlines[index].submission = status?;
        }

        deadlines.sort_by_key(|item| (item.due_at, item.id));
        Ok(ClassroomTimeline {
            deadlines,
            from,
            through,
            refreshed_at: timestamp()?,
            complete,
        })
    }

    /// The student's in-progress courses: id and name.
    async fn classroom_courses(&self, context: &Context) -> AuthResult<Vec<(u64, String)>> {
        let key = self.classroom_key.as_deref().ok_or(SESSION_EXPIRED)?;
        let reply = self
            .classroom_ajax(
                key,
                COURSES,
                json!({ "classification": "inprogress", "limit": 0, "offset": 0, "sort": "fullname" }),
                context,
            )
            .await?;
        let result = ajax_result(reply)?;
        Ok(result
            .pointer("/courses")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
            .filter_map(|course| {
                let id = course.get("id")?.as_u64().filter(|id| *id > 1)?;
                let name = plain_text(course.get("fullname")?.as_str()?);
                Some((id, name))
            })
            .collect())
    }

    pub(in crate::auth) async fn classroom_grades(
        &self,
        context: &Context,
    ) -> AuthResult<ClassroomGrades> {
        let body = self
            .classroom_page("/grade/report/overview/index.php", context)
            .await?;
        Ok(ClassroomGrades {
            courses: overview_grades(&body),
        })
    }

    pub(in crate::auth) async fn classroom_course_grades(
        &self,
        course_id: u64,
        context: &Context,
    ) -> AuthResult<CourseGradeItems> {
        if course_id <= 1 {
            return Err("This is not a Classroom course.".into());
        }
        let body = self
            .classroom_page(
                &format!("/grade/report/user/index.php?id={course_id}"),
                context,
            )
            .await?;
        Ok(CourseGradeItems {
            items: grade_items(&body),
        })
    }

    pub(in crate::auth) async fn classroom_announcements(
        &self,
        context: &Context,
    ) -> AuthResult<ClassroomAnnouncements> {
        let courses: Vec<(u64, String)> = self
            .classroom_courses(context)
            .await?
            .into_iter()
            .take(ANNOUNCEMENT_COURSES)
            .collect();
        let checked = courses.len();
        let results = stream::iter(courses)
            .map(|(id, name)| async move {
                let course = self
                    .classroom_page(&format!("/course/view.php?id={id}"), context)
                    .await?;
                let Some(forum) = news_forum(&course, &self.origin) else {
                    return Ok(Vec::new());
                };
                let page = self.classroom_page(&forum, context).await?;
                Ok::<_, String>(forum_posts(&page, &self.origin, &name))
            })
            .buffer_unordered(PAGE_CONCURRENCY)
            .collect::<Vec<_>>()
            .await;
        let mut posts = Vec::new();
        for result in results {
            match result {
                Ok(found) => posts.extend(found),
                Err(error) if error == SESSION_EXPIRED => return Err(error),
                // One course failing should not hide the others.
                Err(_) => {}
            }
        }
        posts.sort_by(|a, b| b.posted_at.cmp(&a.posted_at).then(b.id.cmp(&a.id)));
        Ok(ClassroomAnnouncements {
            posts,
            courses_checked: checked,
        })
    }
}

fn timestamp() -> AuthResult<u64> {
    SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map(|elapsed| elapsed.as_secs())
        .map_err(|_| "Check your device clock and retry.".into())
}

/// Every (year, month) in Jakarta time from `from` to `through`.
fn months_between(from: u64, through: u64) -> Vec<(i64, u32)> {
    let month_of = |time: u64| {
        let days = ((time + WIB_OFFSET) / DAY) as i64;
        // Civil-from-days (Howard Hinnant's algorithm).
        let z = days + 719_468;
        let era = z.div_euclid(146_097);
        let doe = z - era * 146_097;
        let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        let mp = (5 * doy + 2) / 153;
        let month = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
        let year = yoe + era * 400 + i64::from(month <= 2);
        (year, month)
    };
    let (mut year, mut month) = month_of(from);
    let last = month_of(through);
    let mut months = vec![(year, month)];
    while (year, month) < last && months.len() < 6 {
        month += 1;
        if month > 12 {
            month = 1;
            year += 1;
        }
        months.push((year, month));
    }
    months
}

/// The data of a single AJAX reply, with Moodle's errors mapped.
fn ajax_result(reply: Value) -> AuthResult<Value> {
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
        return Err("Classroom could not load this data. Please retry.".into());
    }
    Ok(result.get("data").cloned().unwrap_or(Value::Null))
}

fn calendar_page(reply: Value) -> AuthResult<CalendarPage> {
    serde_json::from_value(ajax_result(reply)?)
        .map_err(|_| "Classroom returned an invalid deadline timeline.".into())
}

/// Every event in a month view, across its weeks and days.
fn month_events(reply: Value) -> AuthResult<Vec<CalendarEvent>> {
    let data = ajax_result(reply)?;
    Ok(data
        .get("weeks")
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .flat_map(|week| {
            week.get("days")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
        })
        .flat_map(|day| {
            day.get("events")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
        })
        .filter_map(|event| serde_json::from_value(event.clone()).ok())
        .collect())
}

impl CalendarEvent {
    /// A student-facing deadline with a canonical Classroom link, or None
    /// for openings, teacher-only events and links that leave Classroom.
    fn deadline(self, origin: &Url) -> Option<Deadline> {
        let module = self.modulename.as_deref()?;
        if module.is_empty() || !module.bytes().all(|b| b.is_ascii_lowercase()) {
            return None;
        }
        if !matches!(
            self.eventtype.as_str(),
            "due" | "close" | "submissionend" | "expectcompletionon"
        ) {
            return None;
        }
        let url = origin.join(&self.url).ok()?;
        if url.origin() != origin.origin() || url.path() != format!("/mod/{module}/view.php") {
            return None;
        }
        let module_id = url
            .query_pairs()
            .find(|(key, _)| key == "id")?
            .1
            .parse::<u64>()
            .ok()
            .filter(|id| *id > 0)?;
        let kind = Kind::of(module);
        let mut title = plain_text(self.activityname.as_deref().unwrap_or(&self.name));
        if title.is_empty() {
            title = "Classroom activity".into();
        }
        let course = self.course.map(|course| plain_text(&course.fullname));
        Some(Deadline {
            id: self.id,
            title,
            course: course
                .filter(|name| !name.is_empty())
                .unwrap_or_else(|| "Classroom".into()),
            due_at: self.timestart,
            url: origin
                .join(&format!("/mod/{module}/view.php?id={module_id}"))
                .ok()?
                .into(),
            kind,
            submission: if kind == Kind::Assign {
                Submission::Unknown
            } else {
                Submission::NotApplicable
            },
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

/// Text a sighted reader sees: skips Moodle's screen-reader-only spans and
/// collapses whitespace.
fn visible_text(element: ElementRef) -> String {
    fn walk(element: ElementRef, out: &mut String) {
        for child in element.children() {
            match child.value() {
                Node::Text(text) => out.push_str(text),
                Node::Element(el) => {
                    let hidden = el
                        .attr("class")
                        .is_some_and(|c| c.contains("accesshide") || c.contains("sr-only"));
                    if !hidden && let Some(child) = ElementRef::wrap(child) {
                        walk(child, out);
                    }
                }
                _ => {}
            }
        }
    }
    let mut out = String::new();
    walk(element, &mut out);
    out.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn selector(css: &str) -> Selector {
    Selector::parse(css).unwrap()
}

/// The "Submission status" row on an assignment page, in English or
/// Indonesian, mapped to a status. Anything unrecognised is `Unknown`.
fn submission_status(body: &str) -> Submission {
    let html = Html::parse_document(body);
    for row in html.select(&selector(".submissionstatustable tr")) {
        let Some(th) = row.select(&selector("th")).next() else {
            continue;
        };
        let heading = visible_text(th).to_lowercase();
        if !(heading.contains("submission status")
            || heading.contains("status pengiriman")
            || heading.contains("status pengumpulan"))
        {
            continue;
        }
        let Some(td) = row.select(&selector("td")).next() else {
            return Submission::Unknown;
        };
        let class = td.value().attr("class").unwrap_or("");
        let text = visible_text(td).to_lowercase();
        return if class.contains("submissionstatussubmitted")
            || text.contains("submitted for grading")
            || text.contains("dikirim untuk dinilai")
            || text.contains("telah dikumpulkan")
        {
            Submission::Submitted
        } else if class.contains("submissionstatusdraft") || text.contains("draft") {
            Submission::Draft
        } else if text.contains("nothing to be submitted") || text.contains("nothing to submit") {
            Submission::NothingToSubmit
        } else if text.contains("no submission")
            || text.contains("no attempt")
            || text.contains("belum ada")
            || text.contains("tidak ada")
        {
            Submission::NotSubmitted
        } else {
            Submission::Unknown
        };
    }
    Submission::Unknown
}

/// A cell's visible text, or None for Moodle's empty markers.
fn cell(text: String) -> Option<String> {
    let text = text.trim().to_owned();
    (!text.is_empty() && text != "-" && text != "–").then_some(text)
}

/// Rows of the grade overview: each course with its total, if graded.
fn overview_grades(body: &str) -> Vec<CourseGrade> {
    let html = Html::parse_document(body);
    let mut seen = HashSet::new();
    html.select(&selector("table.generaltable tbody tr"))
        .filter_map(|row| {
            let link = row.select(&selector("td.c0 a[href]")).next()?;
            let href = Url::parse(link.value().attr("href")?).ok()?;
            let course_id = href
                .query_pairs()
                .find(|(key, _)| key == "id")?
                .1
                .parse::<u64>()
                .ok()
                .filter(|id| *id > 1)?;
            if !seen.insert(course_id) {
                return None;
            }
            let course = visible_text(link);
            let grade = row
                .select(&selector("td.c1"))
                .next()
                .and_then(|td| cell(visible_text(td)));
            Some(CourseGrade {
                course_id,
                course,
                grade,
            })
        })
        .collect()
}

/// Items in a course's user grade report, by Moodle's column classes.
fn grade_items(body: &str) -> Vec<GradeItem> {
    let html = Html::parse_document(body);
    let column = |row: ElementRef, name: &str| {
        row.select(&selector(&format!("td.column-{name}")))
            .next()
            .and_then(|td| cell(visible_text(td)))
    };
    html.select(&selector("table.user-grade tbody tr"))
        .filter_map(|row| {
            let name_cell = row
                .select(&selector("th.column-itemname, td.column-itemname"))
                .next()?;
            let name = visible_text(name_cell);
            if name.is_empty() {
                return None;
            }
            let class = name_cell.value().attr("class").unwrap_or("");
            let has_grade = row.select(&selector("td.column-grade")).next().is_some();
            Some(GradeItem {
                group: !has_grade
                    || class.contains("category")
                    || class.contains("baggt")
                    || class.contains("baggb"),
                grade: column(row, "grade"),
                range: column(row, "range"),
                percentage: column(row, "percentage"),
                weight: column(row, "weight"),
                feedback: column(row, "feedback"),
                name,
            })
        })
        .collect()
}

/// The course's announcements forum: a forum link named like one, or the
/// first forum on the page (Moodle puts the news forum first).
fn news_forum(body: &str, origin: &Url) -> Option<String> {
    let html = Html::parse_document(body);
    let mut first = None;
    for link in html.select(&selector("a[href*='/mod/forum/view.php']")) {
        let Some(url) = link.value().attr("href").and_then(|h| origin.join(h).ok()) else {
            continue;
        };
        if url.origin() != origin.origin() || url.path() != "/mod/forum/view.php" {
            continue;
        }
        let Some(id) = url
            .query_pairs()
            .find(|(key, _)| key == "id")
            .and_then(|(_, v)| v.parse::<u64>().ok())
            .filter(|id| *id > 0)
        else {
            continue;
        };
        let path = format!("/mod/forum/view.php?id={id}");
        let name = visible_text(link).to_lowercase();
        if ["announcement", "pengumuman", "news", "berita"]
            .iter()
            .any(|word| name.contains(word))
        {
            return Some(path);
        }
        first.get_or_insert(path);
    }
    first
}

/// Discussions listed on a forum page, newest first as Moodle shows them.
fn forum_posts(body: &str, origin: &Url, course: &str) -> Vec<Announcement> {
    let html = Html::parse_document(body);
    let mut seen = HashSet::new();
    let mut posts = Vec::new();
    for link in html.select(&selector("a[href*='/mod/forum/discuss.php']")) {
        let Some(url) = link.value().attr("href").and_then(|h| origin.join(h).ok()) else {
            continue;
        };
        if url.origin() != origin.origin() || url.path() != "/mod/forum/discuss.php" {
            continue;
        }
        // Reply and permalink anchors carry `parent` or a fragment.
        if url.query_pairs().any(|(key, _)| key == "parent") || url.fragment().is_some() {
            continue;
        }
        let Some(id) = url
            .query_pairs()
            .find(|(key, _)| key == "d")
            .and_then(|(_, v)| v.parse::<u64>().ok())
            .filter(|id| *id > 0)
        else {
            continue;
        };
        let mut title = visible_text(link);
        if title.is_empty() {
            title = link.value().attr("title").unwrap_or("").trim().to_owned();
        }
        if title.is_empty() || !seen.insert(id) {
            continue;
        }
        let posted_at = link
            .ancestors()
            .filter_map(ElementRef::wrap)
            .find(|el| el.value().name() == "tr" || el.value().attr("data-discussionid").is_some())
            .and_then(|row| row.select(&selector("time[datetime]")).next())
            .and_then(|time| time.value().attr("datetime"))
            .map(str::to_owned);
        posts.push(Announcement {
            id,
            title,
            course: course.to_owned(),
            url: format!("{}mod/forum/discuss.php?d={id}", origin.as_str()),
            posted_at,
        });
        if posts.len() == POSTS_PER_COURSE {
            break;
        }
    }
    posts
}

#[cfg(test)]
mod tests {
    use super::*;

    fn origin() -> Url {
        Url::parse("https://classroom.its.ac.id/").unwrap()
    }

    fn event(module: &str, kind: &str, url: &str) -> CalendarEvent {
        serde_json::from_value(json!({
            "id": 10, "name": "A &amp; B", "modulename": module, "eventtype": kind,
            "timestart": 123, "url": url
        }))
        .unwrap()
    }

    #[test]
    fn deadlines_keep_student_due_dates_with_canonical_links() {
        let mut page = calendar_page(json!([{"error": false, "data": {"events": [{
            "id": 10, "name": "Submission due", "activityname": "A &amp; B",
            "modulename": "assign", "eventtype": "due", "timestart": 123,
            "course": {"fullname": "Engineering"},
            "url": "https://classroom.its.ac.id/mod/assign/view.php?id=45&unexpected=value"
        }]}}]))
        .ok()
        .unwrap();
        let mut teacher = page.events.pop().unwrap();
        teacher.eventtype = "gradingdue".into();
        assert!(teacher.deadline(&origin()).is_none());

        assert!(
            event(
                "assign",
                "due",
                "https://example.org/mod/assign/view.php?id=45"
            )
            .deadline(&origin())
            .is_none()
        );
        let assignment = event(
            "assign",
            "due",
            "/mod/assign/view.php?id=45&unexpected=value",
        )
        .deadline(&origin())
        .unwrap();
        assert_eq!(assignment.title, "A & B");
        assert_eq!(
            assignment.url,
            "https://classroom.its.ac.id/mod/assign/view.php?id=45"
        );
        assert_eq!(assignment.due_at, 123);
        assert_eq!(assignment.submission, Submission::Unknown);
    }

    #[test]
    fn other_activity_kinds_are_deadlines_when_they_close() {
        let quiz = event("quiz", "close", "/mod/quiz/view.php?id=7")
            .deadline(&origin())
            .unwrap();
        assert_eq!(quiz.kind, Kind::Quiz);
        assert_eq!(quiz.submission, Submission::NotApplicable);
        assert!(
            event("quiz", "open", "/mod/quiz/view.php?id=7")
                .deadline(&origin())
                .is_none()
        );
        // The link must match the module it claims to be.
        assert!(
            event("quiz", "close", "/mod/assign/view.php?id=7")
                .deadline(&origin())
                .is_none()
        );
        assert!(
            event("../x", "due", "/mod/../x/view.php?id=7")
                .deadline(&origin())
                .is_none()
        );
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

    #[test]
    fn month_view_events_are_collected_across_days() {
        let reply = json!([{"error": false, "data": {"weeks": [
            {"days": [{"events": []}, {"events": [{
                "id": 3, "name": "Quiz closes", "modulename": "quiz", "eventtype": "close",
                "timestart": 50, "url": "/mod/quiz/view.php?id=9"
            }]}]},
            {"days": [{"events": [{"id": 4, "name": "broken"}]}]}
        ]}}]);
        let events = month_events(reply).unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].id, 3);
        assert!(
            month_events(
                json!([{"error": true, "exception": {"errorcode": "servicenotavailable"}}])
            )
            .is_err()
        );
    }

    #[test]
    fn months_cover_the_window_in_jakarta_time() {
        // 2026-11-18 00:00 WIB to 2026-12-30 23:59 WIB.
        let from = 1_794_934_800;
        let through = from + 43 * DAY - 1;
        assert_eq!(months_between(from, through), vec![(2026, 11), (2026, 12)]);
        // 2026-12-31 17:00 UTC is already January in Jakarta.
        assert_eq!(
            months_between(1_798_736_400, 1_798_736_400),
            vec![(2027, 1)]
        );
    }

    fn status_page(cell: &str) -> String {
        format!(
            r#"<div class="submissionstatustable"><table class="generaltable"><tbody>
            <tr><th class="cell c0">Submission status</th>{cell}</tr>
            <tr><th>Grading status</th><td>Not graded</td></tr></tbody></table></div>"#
        )
    }

    #[test]
    fn submission_status_reads_the_status_row() {
        let read = |cell: &str| submission_status(&status_page(cell));
        assert_eq!(
            read(r#"<td class="cell c1 lastcol">No submissions have been made yet</td>"#),
            Submission::NotSubmitted
        );
        assert_eq!(
            read(r#"<td class="submissionstatussubmitted cell c1">Submitted for grading</td>"#),
            Submission::Submitted
        );
        assert_eq!(read("<td>Draft (not submitted)</td>"), Submission::Draft);
        assert_eq!(read("<td>No attempt</td>"), Submission::NotSubmitted);
        assert_eq!(read("<td>Something new</td>"), Submission::Unknown);
        assert_eq!(submission_status("<p>No table</p>"), Submission::Unknown);
    }

    #[test]
    fn grade_overview_lists_courses_and_totals() {
        let body = r#"<table class="flexible table generaltable"><tbody>
            <tr><td class="cell c0"><a href="https://classroom.its.ac.id/course/user.php?mode=grade&id=812&user=5">Data Mining (A)</a></td><td class="cell c1">-</td></tr>
            <tr><td class="cell c0"><a href="https://classroom.its.ac.id/course/user.php?mode=grade&id=900&user=5">Ethics (B)</a></td><td class="cell c1">87.50</td></tr>
            <tr><td class="cell c0"><a href="https://classroom.its.ac.id/course/user.php?mode=grade&id=900&user=5">Ethics (B)</a></td><td class="cell c1">87.50</td></tr>
            <tr class="emptyrow"><td class="cell c0"></td><td class="cell c1"></td></tr>
            </tbody></table>"#;
        assert_eq!(
            overview_grades(body),
            vec![
                CourseGrade {
                    course_id: 812,
                    course: "Data Mining (A)".into(),
                    grade: None
                },
                CourseGrade {
                    course_id: 900,
                    course: "Ethics (B)".into(),
                    grade: Some("87.50".into())
                },
            ]
        );
    }

    #[test]
    fn grade_items_use_column_classes_and_skip_hidden_text() {
        let body = r#"<table class="generaltable boxaligncenter user-grade"><tbody>
            <tr><th class="level1 column-itemname category"><span class="accesshide">Category</span>Data Mining</th></tr>
            <tr><th class="level2 item column-itemname"><a href="x">Quiz 1</a></th>
                <td class="column-weight">20.00 %</td><td class="column-grade">80.00</td>
                <td class="column-range">0–100</td><td class="column-percentage">80.00 %</td>
                <td class="column-feedback">Good</td></tr>
            <tr><th class="level1 baggt column-itemname"><span class="accesshide">Aggregation</span>Course total</th>
                <td class="column-weight">-</td><td class="column-grade">-</td></tr>
            </tbody></table>"#;
        let items = grade_items(body);
        assert_eq!(items.len(), 3);
        assert!(items[0].group);
        assert_eq!(items[0].name, "Data Mining");
        assert_eq!(items[1].name, "Quiz 1");
        assert!(!items[1].group);
        assert_eq!(items[1].grade.as_deref(), Some("80.00"));
        assert_eq!(items[1].percentage.as_deref(), Some("80.00 %"));
        assert_eq!(items[1].feedback.as_deref(), Some("Good"));
        assert_eq!(items[2].name, "Course total");
        assert!(items[2].group);
        assert_eq!(items[2].grade, None);
    }

    #[test]
    fn news_forum_prefers_announcements_and_stays_on_classroom() {
        let body = r#"
            <a href="https://evil.example/mod/forum/view.php?id=1">Announcements</a>
            <a href="https://classroom.its.ac.id/mod/forum/view.php?id=20">Diskusi</a>
            <a href="https://classroom.its.ac.id/mod/forum/view.php?id=21"><span class="accesshide">Forum</span>Pengumuman</a>"#;
        assert_eq!(
            news_forum(body, &origin()).as_deref(),
            Some("/mod/forum/view.php?id=21")
        );
        let plain = r#"<a href="/mod/forum/view.php?id=30">General</a>"#;
        assert_eq!(
            news_forum(plain, &origin()).as_deref(),
            Some("/mod/forum/view.php?id=30")
        );
        assert_eq!(news_forum("<p>none</p>", &origin()), None);
    }

    #[test]
    fn forum_posts_list_discussions_once() {
        let body = r#"<table class="discussion-list"><tbody>
            <tr class="discussion" data-discussionid="5">
              <th class="topic"><a href="https://classroom.its.ac.id/mod/forum/discuss.php?d=5" title="Quiz moved">Quiz moved</a></th>
              <td><time datetime="2026-11-30T09:00:00+07:00">30 Nov</time>
                  <a href="https://classroom.its.ac.id/mod/forum/discuss.php?d=5&parent=77">Last post</a></td></tr>
            <tr class="discussion" data-discussionid="4">
              <th><a href="/mod/forum/discuss.php?d=4">Welcome</a></th></tr>
            <tr><th><a href="https://evil.example/mod/forum/discuss.php?d=9">Phish</a></th></tr>
            </tbody></table>
            <div class="forumnodiscuss alert">(No announcements have been posted yet.)</div>"#;
        let posts = forum_posts(body, &origin(), "Data Mining");
        assert_eq!(posts.len(), 2);
        assert_eq!(posts[0].title, "Quiz moved");
        assert_eq!(
            posts[0].posted_at.as_deref(),
            Some("2026-11-30T09:00:00+07:00")
        );
        assert_eq!(
            posts[0].url,
            "https://classroom.its.ac.id/mod/forum/discuss.php?d=5"
        );
        assert_eq!(posts[1].id, 4);
        assert_eq!(posts[1].posted_at, None);
        assert!(
            forum_posts(
                r#"<div class="forumnodiscuss">None yet.</div>"#,
                &origin(),
                "X"
            )
            .is_empty()
        );
    }
}
