import { activityLabels, stillOpen } from "../assignments/status";
import { eventTimestamp, type AgendaEvent } from "../data";
import { relativeTime } from "../format";

const minute = 60_000;
const hour = 60 * minute;

/** How long before a class starts to remind the student. */
export const classLead = 15 * minute;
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
        title: `${event.title} starts at ${event.time}`,
        body: event.location
          ? `Room ${event.location}, ${event.course}.`
          : `${event.course}.`,
      });
      continue;
    }

    if (!prefs.deadlines || event.undated || !stillOpen(event)) continue;
    const lead = deadlineLeads.find((lead) => at - lead <= now);
    if (lead === undefined) continue;
    const key = noticeKey(event, lead);
    if (sent.has(key)) continue;
    const label = activityLabels[event.activity ?? "other"];
    notices.push({
      key,
      at,
      title: `${label} due ${relativeTime(at, now)}`,
      body: `${event.title}, ${event.course}. Due at ${event.time} WIB.`,
    });
  }
  return notices;
}
