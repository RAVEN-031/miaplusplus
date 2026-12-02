import { describe, expect, it } from "vitest";
import { graduation, requiredIps } from "./record";

describe("graduation", () => {
  it("projects the finish at the student's pace", () => {
    const plan = graduation(100, 144, 5);
    expect(plan.remaining).toBe(44);
    expect(plan.pace).toBe(20);
    expect(plan.semestersLeft).toBe(3);
    expect(plan.finishSemester).toBe(8);
  });

  it("reports a reached requirement", () => {
    const plan = graduation(146, 144, 8);
    expect(plan.remaining).toBe(0);
    expect(plan.semestersLeft).toBe(0);
  });

  it("cannot project without history", () => {
    const plan = graduation(0, 144, 0);
    expect(plan.pace).toBeNull();
    expect(plan.finishSemester).toBeNull();
  });
});

describe("requiredIps", () => {
  it("works out the needed average", () => {
    // 3.20 over 100 SKS; 3.50 over 144 needs (504 − 320) / 44 = 4.18, so out of
    // reach; straight 4.00s give (320 + 176) / 144 = 3.44.
    expect(requiredIps(3.2, 100, 3.5, 44)).toEqual({
      kind: "out_of_reach",
      best: 3.44,
    });
    // 3.40 over 72 SKS; 3.50 over 144 needs 3.60.
    expect(requiredIps(3.4, 72, 3.5, 72)).toEqual({
      kind: "possible",
      ips: 3.6,
    });
  });

  it("says when the target is already safe", () => {
    expect(requiredIps(3.9, 100, 2.0, 44)).toEqual({ kind: "reached" });
  });

  it("handles no remaining SKS", () => {
    expect(requiredIps(3.6, 144, 3.5, 0)).toEqual({ kind: "reached" });
    expect(requiredIps(3.4, 144, 3.5, 0)).toEqual({
      kind: "out_of_reach",
      best: 3.4,
    });
  });
});
