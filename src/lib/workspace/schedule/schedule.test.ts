import { describe, expect, it } from "vitest";
import type { AgendaEvent } from "../data";
import { byTime } from "./schedule";

describe("byTime", () => {
  it("groups deadlines that share a due time, in order", () => {
    const due = (id: string, time: string) =>
      ({ id, time, kind: "deadline", title: id }) as AgendaEvent;
    expect(
      byTime([due("a", "10:00"), due("b", "23:59"), due("c", "23:59")]).map(
        (group) => [group.time, group.events.map((event) => event.id)],
      ),
    ).toEqual([
      ["10:00", ["a"]],
      ["23:59", ["b", "c"]],
    ]);
  });
});
