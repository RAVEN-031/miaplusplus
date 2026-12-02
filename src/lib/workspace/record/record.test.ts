import { describe, expect, it } from "vitest";
import { currentSks } from "./record";

describe("currentSks", () => {
  it("adds the timetable's credit load", () => {
    expect(currentSks([{ sks: 3 }, { sks: 4 }, { sks: null }, {}])).toBe(7);
    expect(currentSks([{ sks: -2 }, { sks: 3 }])).toBe(3);
    expect(currentSks(null)).toBe(0);
  });
});
