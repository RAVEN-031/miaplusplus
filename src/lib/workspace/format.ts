import { addDays, eventTimestamp, formatDay, type AgendaEvent } from "./data";
import { translate, type Language } from "../i18n/messages";

const minute = 60_000;

/** "in 42 min", "in 3 h", "in 2 days", "42 min ago", "now". */
export function relativeTime(
  target: number,
  now: number,
  language: Language = "en",
  style: "relative" | "remaining" = "relative",
): string {
  const delta = target - now;
  // Round once to whole minutes, then pick the unit, so the boundary reads
  // "1 h" rather than "60 min"; anything under a day stays in hours.
  const total = Math.round(Math.abs(delta) / minute);
  if (total < 1) return translate(language, "now");
  let duration: string;
  if (total < 60)
    duration = translate(language, "{count} min", { count: total });
  else if (total < 24 * 60) {
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    const rounded = Math.round(total / 60);
    // Under a day stays in hours, so "Today, 23:59" never reads "in 1 day".
    duration =
      hours < 4 && minutes >= 5
        ? formatMinutes(hours * 60 + minutes, language)
        : translate(language, "{count} h", { count: Math.min(rounded, 24) });
  } else {
    const days = Math.round(total / (24 * 60));
    duration = translate(
      language,
      days === 1 ? "{count} day" : "{count} days",
      { count: days },
    );
  }
  if (style === "remaining")
    return translate(language, "{value1} left", { value1: duration });
  return translate(language, delta > 0 ? "in {duration}" : "{duration} ago", {
    duration,
  });
}

/** "Today", "Tomorrow", "Yesterday", or "Thu 3 Dec". */
export function dayLabel(
  date: string,
  today: string,
  language: Language = "en",
): string {
  if (date === today) return translate(language, "Today");
  if (date === addDays(today, 1)) return translate(language, "Tomorrow");
  if (date === addDays(today, -1)) return translate(language, "Yesterday");
  return formatDay(
    date,
    { weekday: "short", day: "numeric", month: "short" },
    language === "id" ? "id-ID" : "en-GB",
  );
}

export const longDate = {
  weekday: "long",
  day: "numeric",
  month: "long",
} as const;

/** "2 h 30 min" between two "HH:MM" times. */
export function duration(
  start: string,
  end?: string,
  language: Language = "en",
): string {
  return end ? formatMinutes(minutesBetween(start, end), language) : "";
}

/** Minutes from one HH:MM time to a later one on the same day. */
export function minutesBetween(start: string, end: string): number {
  const [h1, m1] = start.split(":").map(Number);
  const [h2, m2] = end.split(":").map(Number);
  return h2 * 60 + m2 - (h1 * 60 + m1);
}

/** "2 h 30 min", "45 min" or "3 h"; empty for no time. */
export function formatMinutes(
  total: number,
  language: Language = "en",
): string {
  if (!(total > 0)) return "";
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return [
    hours && translate(language, "{count} h", { count: hours }),
    minutes && translate(language, "{count} min", { count: minutes }),
  ]
    .filter(Boolean)
    .join(" ");
}

/** Class count and time in class for a set of events, e.g. a day or week. */
export function classLoad(
  events: { kind: string; time: string; endTime?: string }[],
) {
  let count = 0;
  let minutes = 0;
  for (const event of events) {
    if (event.kind !== "class") continue;
    count++;
    if (event.endTime)
      minutes += Math.max(0, minutesBetween(event.time, event.endTime));
  }
  return { count, minutes, deadlines: events.length - count };
}

export function endTimestamp(event: AgendaEvent): number {
  if (!event.endTime) return eventTimestamp(event);
  return Date.parse(`${event.date}T${event.endTime}:00+07:00`);
}

/** Where a schedule item stands relative to now. */
export type Standing = "done" | "now" | "next" | "later";

export function standing(
  event: AgendaEvent,
  now: number,
  next: AgendaEvent | undefined,
): Standing {
  const start = eventTimestamp(event);
  const end = event.kind === "class" ? endTimestamp(event) : start;
  if (end < now) return "done";
  if (event.kind === "class" && start <= now) return "now";
  return next?.id === event.id ? "next" : "later";
}

/** "Due 23:59", "12:00–14:40". */
export function timeRange(
  event: AgendaEvent,
  language: Language = "en",
): string {
  if (event.kind === "deadline")
    return translate(language, "Due {value1}", { value1: event.time });
  return event.endTime ? `${event.time}–${event.endTime}` : event.time;
}

/** The course an item belongs to: a class's title, a deadline's course. */
export function courseOf(event: AgendaEvent): string {
  return (
    event.courseIdentity ||
    (event.kind === "class" ? event.title : event.course || event.title)
  );
}
