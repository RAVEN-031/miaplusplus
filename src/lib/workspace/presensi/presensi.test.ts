import { describe, expect, it } from "vitest";
import {
  allowanceText,
  attendanceRisk,
  attendedShare,
  byRisk,
} from "./presensi";

const stats = (hadir: number, izin = 0, sakit = 0, alpa = 0) => ({
  hadir,
  izin,
  sakit,
  alpa,
});

describe("attendanceRisk", () => {
  it("allows 3 misses of 16 meetings at 80%", () => {
    const risk = attendanceRisk(stats(10), 80);
    expect(risk.required).toBe(13);
    expect(risk.allowance).toBe(3);
    expect(risk.state).toBe("safe");
    expect(risk.rate).toBe(100);
  });

  it("uses up the allowance with absences", () => {
    expect(attendanceRisk(stats(9, 0, 0, 2), 80).state).toBe("watch");
    expect(attendanceRisk(stats(9, 0, 0, 3), 80).state).toBe("risk");
    const over = attendanceRisk(stats(9, 0, 0, 4), 80);
    expect(over.state).toBe("over");
    expect(over.allowance).toBe(-1);
  });

  it("counts excused and sick as attended", () => {
    const risk = attendanceRisk(stats(8, 2, 1), 80);
    expect(risk.attended).toBe(11);
    expect(risk.allowance).toBe(3);
    expect(attendanceRisk(stats(8, 2, 1, 1), 80).allowance).toBe(2);
  });

  it("grows the plan when more meetings were recorded than planned", () => {
    const risk = attendanceRisk(stats(18), 80);
    expect(risk.required).toBe(15);
    expect(risk.allowance).toBe(3);
  });

  it("handles no recorded meetings", () => {
    const risk = attendanceRisk(
      { hadir: null, izin: null, sakit: null, alpa: null },
      80,
    );
    expect(risk.rate).toBeNull();
    expect(risk.allowance).toBe(3);
  });
});

describe("allowanceText and byRisk", () => {
  it("describes the allowance", () => {
    expect(allowanceText(attendanceRisk(stats(10), 80))).toBe(
      "3 absences left",
    );
    expect(allowanceText(attendanceRisk(stats(9, 0, 0, 2), 80))).toBe(
      "1 absence left",
    );
    expect(allowanceText(attendanceRisk(stats(9, 0, 0, 5), 80))).toBe(
      "2 meetings below the minimum",
    );
  });

  it("orders by smallest allowance first", () => {
    const items = [
      { id: "a", risk: attendanceRisk(stats(10), 80) },
      { id: "b", risk: attendanceRisk(stats(9, 0, 0, 3), 80) },
    ];
    expect(byRisk(items).map((item) => item.id)).toEqual(["b", "a"]);
  });
});

describe("attendedShare", () => {
  it("counts excused and sick as attended", () => {
    expect(attendedShare({ hadir: 10, izin: 1, sakit: 0, alpa: 0 })).toEqual({
      attended: 11,
      recorded: 11,
      rate: 100,
    });
    expect(attendedShare({ hadir: 8, izin: 0, sakit: 1, alpa: 2 }).rate).toBe(
      82,
    );
  });
  it("has no rate before anything is recorded", () => {
    expect(
      attendedShare({ hadir: null, izin: null, sakit: null, alpa: null }).rate,
    ).toBeNull();
  });
});
