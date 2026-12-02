import { describe, expect, it } from "vitest";
import type { AgendaEvent } from "../data";
import {
  campusSpan,
  clockOf,
  freeBlocks,
  gapsBetweenClasses,
} from "./schedule";

const cls = (time: string, endTime: string): AgendaEvent => ({
  id: `c-${time}`,
  kind: "class",
  title: "Class",
  course: "X",
  date: "2026-12-07",
  time,
  endTime,
});

describe("free time", () => {
  const day = [cls("07:30", "10:00"), cls("13:00", "14:40")];

  it("finds gaps between classes", () => {
    expect(gapsBetweenClasses(day)).toEqual([
      { start: 600, end: 780, minutes: 180 },
    ]);
    expect(campusSpan(day)).toBe(430);
  });

  it("includes the morning and evening in free blocks", () => {
    expect(
      freeBlocks(day).map((b) => [clockOf(b.start), clockOf(b.end)]),
    ).toEqual([
      ["07:00", "07:30"],
      ["10:00", "13:00"],
      ["14:40", "17:00"],
    ]);
  });

  it("merges overlapping classes and skips short gaps", () => {
    const busy = [
      cls("08:00", "10:00"),
      cls("09:00", "11:00"),
      cls("11:20", "12:00"),
    ];
    expect(gapsBetweenClasses(busy)).toEqual([]);
  });

  it("ignores deadlines and single classes", () => {
    const deadline: AgendaEvent = {
      ...cls("12:00", "12:00"),
      kind: "deadline",
    };
    expect(gapsBetweenClasses([cls("08:00", "09:00"), deadline])).toEqual([]);
  });
});
