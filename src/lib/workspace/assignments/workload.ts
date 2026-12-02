import { classLoad } from "../format";
import { addDays, mondayOf, type AgendaEvent } from "../data";

/** A weekly timetable slot (MIA's regular schedule, or a sample class), as
 *  opposed to a one-off dated class. */
export function isRecurring(event: AgendaEvent): boolean {
  return (
    event.kind === "class" &&
    (event.id.includes("-recurring-") || event.id.startsWith("class-"))
  );
}

/**
 * The regular timetable is only placed on the current week, so copy each
 * weekly slot onto the following weeks. Dated classes stay where they are.
 * Used for load estimates only, never shown as real meetings.
 */
export function repeatWeekly(
  classes: AgendaEvent[],
  today: string,
  weeks: number,
): AgendaEvent[] {
  const monday = mondayOf(today);
  const out = classes.filter((event) => !isRecurring(event));
  for (const event of classes.filter(isRecurring)) {
    const offset = Math.round(
      (Date.parse(`${event.date}T12:00:00Z`) -
        Date.parse(`${monday}T12:00:00Z`)) /
        86_400_000,
    );
    if (offset < 0 || offset > 6) continue;
    for (let week = 0; week < weeks; week++)
      out.push({
        ...event,
        id: `${event.id}-w${week}`,
        date: addDays(monday, week * 7 + offset),
      });
  }
  return out;
}

export type DayLoad = {
  deadlines: number;
  classMinutes: number;
  /** 0 (free) to 3 (heaviest), for a single-hue neutral ramp. */
  level: 0 | 1 | 2 | 3;
};

/**
 * How heavy a day is: each deadline weighs like two hours of class, so a day
 * with two deadlines and a full timetable reads as the heaviest level.
 */
export function dayLoad(events: AgendaEvent[]): DayLoad {
  const { minutes, deadlines } = classLoad(events);
  const score = deadlines * 120 + minutes;
  const level = score === 0 ? 0 : score < 180 ? 1 : score < 360 ? 2 : 3;
  return { deadlines, classMinutes: minutes, level };
}

/** Group events by their date. */
export function byDate(events: AgendaEvent[]): Map<string, AgendaEvent[]> {
  const map = new Map<string, AgendaEvent[]>();
  for (const event of events) {
    const list = map.get(event.date) ?? [];
    list.push(event);
    map.set(event.date, list);
  }
  return map;
}
