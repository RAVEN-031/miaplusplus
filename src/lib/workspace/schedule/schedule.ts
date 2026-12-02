import {
  addDays,
  formatDay,
  minutesOf,
  mondayOf,
  type AgendaEvent,
} from "../data";
import type { ScheduleView } from "../workspace.svelte";

export const viewOptions = [
  { value: "timeline", label: "Timeline", keys: "L" },
  { value: "week", label: "Week", keys: "W" },
  { value: "day", label: "Day", keys: "D" },
  { value: "month", label: "Month", keys: "M" },
  { value: "agenda", label: "Agenda", keys: "A" },
] as const satisfies readonly {
  value: ScheduleView;
  label: string;
  keys: string;
}[];

/** The days a view shows around the selected date. */
export function visibleDays(view: ScheduleView, selected: string): string[] {
  if (view === "day") return [selected];
  if (view === "month") {
    const first = mondayOf(selected.slice(0, 8) + "01");
    return Array.from({ length: 42 }, (_, index) => addDays(first, index));
  }
  const monday = mondayOf(selected);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export function step(
  view: ScheduleView,
  selected: string,
  direction: number,
): string {
  if (view === "day") return addDays(selected, direction);
  if (view === "month") {
    const date = new Date(`${selected.slice(0, 8)}01T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + direction);
    return date.toISOString().slice(0, 10);
  }
  return addDays(selected, direction * 7);
}

export function periodLabel(view: ScheduleView, selected: string): string {
  if (view === "day")
    return formatDay(selected, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  if (view === "month")
    return formatDay(selected, { month: "long", year: "numeric" });
  const monday = mondayOf(selected);
  const sunday = addDays(monday, 6);
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7);
  return `${formatDay(monday, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" })} – ${formatDay(sunday, { day: "numeric", month: "short", year: "numeric" })}`;
}

export const intervalName = (view: ScheduleView) =>
  view === "day" ? "day" : view === "month" ? "month" : "week";

export type Placed = {
  event: AgendaEvent;
  start: number;
  end: number;
  lane: number;
  lanes: number;
};

/** Minutes of a class, with a sensible length when MIA omits the end. */
export function span(event: AgendaEvent) {
  const start = minutesOf(event.time);
  const end = event.endTime ? minutesOf(event.endTime) : start + 50;
  return { start, end: Math.max(end, start + 20) };
}

/** Split overlapping classes into side-by-side lanes. */
export function lanes(events: AgendaEvent[]): Placed[] {
  const placed = events
    .map((event) => ({ event, ...span(event), lane: 0, lanes: 1 }))
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let cluster: Placed[] = [];
  let clusterEnd = -1;
  const close = () => {
    const count = Math.max(1, ...cluster.map((item) => item.lane + 1));
    for (const item of cluster) item.lanes = count;
    cluster = [];
  };
  for (const item of placed) {
    if (item.start >= clusterEnd) {
      close();
      clusterEnd = -1;
    }
    const taken = new Set(
      cluster.filter((other) => other.end > item.start).map((o) => o.lane),
    );
    while (taken.has(item.lane)) item.lane++;
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  close();
  return placed;
}

/** Whole-hour window covering every item, never smaller than 07–18. */
export function hourRange(events: AgendaEvent[], includeDeadlines: boolean) {
  let start = 7 * 60;
  let end = 18 * 60;
  for (const event of events) {
    if (event.kind === "deadline" && !includeDeadlines) continue;
    const range =
      event.kind === "class"
        ? span(event)
        : {
            start: minutesOf(event.time),
            end: minutesOf(event.time) + 1,
          };
    start = Math.min(start, Math.floor(range.start / 60) * 60);
    end = Math.max(end, Math.ceil(range.end / 60) * 60);
  }
  return { start, end: Math.min(end, 24 * 60) };
}

export type FreeBlock = { start: number; end: number; minutes: number };

/** Gaps of at least `minMinutes` between classes within the day's window.
 *  Times are minutes after midnight. */
export function freeBlocks(
  events: AgendaEvent[],
  dayStart = 7 * 60,
  dayEnd = 17 * 60,
  minMinutes = 30,
): FreeBlock[] {
  const busy = events
    .filter((event) => event.kind === "class")
    .map(span)
    .sort((a, b) => a.start - b.start);
  const blocks: FreeBlock[] = [];
  let cursor = dayStart;
  for (const { start, end } of busy) {
    if (start - cursor >= minMinutes)
      blocks.push({ start: cursor, end: start, minutes: start - cursor });
    cursor = Math.max(cursor, end);
  }
  if (dayEnd - cursor >= minMinutes)
    blocks.push({ start: cursor, end: dayEnd, minutes: dayEnd - cursor });
  return blocks;
}

/** Gaps between the first and last class only: time spent waiting on
 *  campus, not the free morning or evening around it. */
export function gapsBetweenClasses(
  events: AgendaEvent[],
  minMinutes = 30,
): FreeBlock[] {
  const classes = events.filter((event) => event.kind === "class").map(span);
  if (classes.length < 2) return [];
  const first = Math.min(...classes.map((c) => c.start));
  const last = Math.max(...classes.map((c) => c.end));
  return freeBlocks(events, first, last, minMinutes);
}

/** First class start to last class end, in minutes, or 0 with no classes. */
export function campusSpan(events: AgendaEvent[]): number {
  const classes = events.filter((event) => event.kind === "class").map(span);
  if (!classes.length) return 0;
  return (
    Math.max(...classes.map((c) => c.end)) -
    Math.min(...classes.map((c) => c.start))
  );
}

/** "10:40" from minutes after midnight. */
export function clockOf(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
