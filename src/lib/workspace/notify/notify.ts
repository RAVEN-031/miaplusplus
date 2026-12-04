import { activityLabels, stillOpen } from "../assignments/status";
import { eventTimestamp, formatJakartaTime, type AgendaEvent } from "../data";
import { relativeTime } from "../format";
import { liveTitle, openForCheckIn, type LiveClass } from "../presensi/checkin";
import { translate, type Language } from "../../i18n/messages";

const minute = 60_000;
const hour = 60 * minute;

/** How long before a class starts to remind the student. */
export const classLead = 30 * minute;
/** Reminders before a deadline, nearest first. */
export const deadlineLeads = [hour, 24 * hour] as const;

export type NotifyPrefs = { classes: boolean; deadlines: boolean };

export type Notice = {
  key: string;
  /** When the event starts or is due, to prune old keys later. */
  at: number;
  title: string;
  body: string;
};

/** Recurring classes reuse their id every week, so the time is part of it. */
export function noticeKey(event: AgendaEvent, lead: number): string {
  return `${event.id}@${eventTimestamp(event)}#${lead}`;
}

/**
 * The reminders that are due now and not yet sent. A deadline only gets
 * its nearest reached reminder, so opening the app 30 minutes before it is
 * due sends one notice rather than both.
 */
export function dueNotices(
  events: AgendaEvent[],
  now: number,
  sent: ReadonlySet<string>,
  prefs: NotifyPrefs,
  language: Language = "en",
): Notice[] {
  const notices: Notice[] = [];
  for (const event of events) {
    const at = eventTimestamp(event);
    if (!Number.isFinite(at) || at <= now) continue;

    if (event.kind === "class") {
      if (!prefs.classes || at - classLead > now) continue;
      const key = noticeKey(event, classLead);
      if (sent.has(key)) continue;
      notices.push({
        key,
        at,
        title: translate(language, "{title} starts at {time}", {
          title: event.title,
          time: event.time,
        }),
        body: event.location
          ? translate(language, "Room {room}, {course}.", {
              room: event.location,
              course: event.course,
            })
          : `${event.course}.`,
      });
      continue;
    }

    if (!prefs.deadlines || event.undated || !stillOpen(event)) continue;
    const lead = deadlineLeads.find((lead) => at - lead <= now);
    if (lead === undefined) continue;
    const key = noticeKey(event, lead);
    if (sent.has(key)) continue;
    const activity = translate(
      language,
      activityLabels[event.activity ?? "other"],
    );
    notices.push({
      key,
      at,
      title: translate(language, "{activity} due {when}", {
        activity,
        when: relativeTime(at, now, language),
      }),
      body: translate(language, "{title}, {course}. Due at {time} WIB.", {
        title: event.title,
        course: event.course,
        time: event.time,
      }),
    });
  }
  return notices;
}

/** How long before a class ends to remind a student who has not checked in. */
export const checkInLastCall = 30 * minute;

/**
 * Reminders while Presensi waits for the student's code: one when check-in
 * opens, and a last call when the class has 30 minutes left. Opening the
 * app inside those 30 minutes sends only the last call.
 */
export function checkInNotices(
  live: LiveClass | null | undefined,
  endsAt: number | undefined,
  now: number,
  sent: ReadonlySet<string>,
  prefs: NotifyPrefs,
  language?: Language,
): Notice[] {
  if (!prefs.classes || !live || !openForCheckIn(live)) return [];
  const course = liveTitle(live, language, language !== undefined);
  const known = endsAt !== undefined && Number.isFinite(endsAt);
  if (known && now >= endsAt) return [];
  if (known && now >= endsAt - checkInLastCall) {
    const key = `checkin-last-${live.id_tm_kuliah}`;
    if (sent.has(key)) return [];
    return [
      {
        key,
        at: endsAt,
        title: translate(language ?? "en", "Presensi still waiting: {course}", {
          course,
        }),
        body: translate(
          language ?? "en",
          "You haven't checked in. Class ends at {time}.",
          { time: formatJakartaTime(new Date(endsAt)) },
        ),
      },
    ];
  }
  const key = `checkin-${live.id_tm_kuliah}`;
  if (sent.has(key)) return [];
  return [
    {
      key,
      // Kept for a few hours, then pruned like any other reminder.
      at: known ? endsAt : now + 4 * hour,
      title: translate(language ?? "en", "Check in to {course}", { course }),
      body: translate(
        language ?? "en",
        "Presensi is open. Enter the code from your lecturer in MIA++.",
      ),
    },
  ];
}
