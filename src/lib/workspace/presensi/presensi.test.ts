import { describe, expect, it } from "vitest";
import { allowanceText, attendanceRisk, byRisk } from "./presensi";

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

  it("counts excused and sick only when asked", () => {
    const strict = attendanceRisk(stats(8, 2, 1), 80);
    const lenient = attendanceRisk(stats(8, 2, 1), 80, { countExcused: true });
    expect(strict.allowance).toBe(0);
    expect(lenient.allowance).toBe(3);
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
