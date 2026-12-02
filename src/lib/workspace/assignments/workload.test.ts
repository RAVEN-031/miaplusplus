import { describe, expect, it } from "vitest";
import type { AgendaEvent } from "../data";
import { dayLoad, repeatWeekly } from "./workload";

const event = (over: Partial<AgendaEvent>): AgendaEvent => ({
  id: "x",
  kind: "class",
  title: "T",
  course: "C",
  date: "2026-12-07",
  time: "08:00",
  endTime: "10:00",
  ...over,
});

describe("dayLoad", () => {
  it("weighs deadlines and class time", () => {
    expect(dayLoad([]).level).toBe(0);
    expect(dayLoad([event({})]).level).toBe(1);
    expect(
      dayLoad([event({}), event({ kind: "deadline", id: "d" })]).level,
    ).toBe(2);
    expect(
      dayLoad([
        event({}),
        event({ kind: "deadline", id: "d1" }),
        event({ kind: "deadline", id: "d2" }),
      ]).level,
    ).toBe(3);
  });
});

describe("repeatWeekly", () => {
  it("copies regular slots onto later weeks and keeps dated classes", () => {
    // 2026-12-02 is a Wednesday; its Monday is 2026-11-30.
    const regular = event({ id: "mia-IF1-A-recurring-0", date: "2026-12-01" });
    const dated = event({ id: "mia-IF1-A-dated-0", date: "2026-12-15" });
    const out = repeatWeekly([regular, dated], "2026-12-02", 3);
    expect(out.map((e) => e.date).sort()).toEqual([
      "2026-12-01",
      "2026-12-08",
      "2026-12-15",
      "2026-12-15",
    ]);
  });
});
