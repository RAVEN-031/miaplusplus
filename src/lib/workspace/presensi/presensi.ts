import type { AttendanceStats } from "../data";

/** Meetings in a regular ITS semester, used when MIA gives no plan. */
export const plannedMeetings = 16;

export type RiskState = "safe" | "watch" | "risk" | "over";

export type AttendanceRisk = {
  /** Meetings recorded so far. */
  recorded: number;
  /** Meetings that count toward the minimum. */
  attended: number;
  /** Attended share of recorded meetings, 0–100, or null with none. */
  rate: number | null;
  /** Meetings the student must attend over the whole semester. */
  required: number;
  /** Further meetings the student can miss and still reach the minimum. */
  allowance: number;
  state: RiskState;
};

/**
 * How close a course is to its attendance minimum. The minimum applies to
 * the planned meetings for the semester, so absences already recorded use up
 * an allowance of `planned − required` missed meetings.
 */
export function attendanceRisk(
  stats: AttendanceStats,
  minimum: number,
  options: { countExcused?: boolean; planned?: number } = {},
): AttendanceRisk {
  const hadir = stats.hadir ?? 0;
  const izin = stats.izin ?? 0;
  const sakit = stats.sakit ?? 0;
  const alpa = stats.alpa ?? 0;
  const recorded = hadir + izin + sakit + alpa;
  const attended = hadir + (options.countExcused ? izin + sakit : 0);
  const planned = Math.max(options.planned ?? plannedMeetings, recorded);
  const required = Math.ceil(
    (planned * Math.min(100, Math.max(0, minimum))) / 100,
  );
  const missed = recorded - attended;
  const allowance = planned - required - missed;
  const state: RiskState =
    allowance < 0
      ? "over"
      : allowance === 0
        ? "risk"
        : allowance <= 1
          ? "watch"
          : "safe";
  return {
    recorded,
    attended,
    rate: recorded ? Math.round((attended / recorded) * 100) : null,
    required,
    allowance,
    state,
  };
}

export const riskLabels: Record<RiskState, string> = {
  safe: "On track",
  watch: "Watch",
  risk: "No absences left",
  over: "Below minimum",
};

/** "2 absences left", "1 absence left", "No absences left" or
 *  "1 meeting below the minimum". */
export function allowanceText(risk: AttendanceRisk): string {
  if (risk.allowance > 0)
    return `${risk.allowance} ${risk.allowance === 1 ? "absence" : "absences"} left`;
  if (risk.allowance === 0) return "No absences left";
  const short = -risk.allowance;
  return `${short} ${short === 1 ? "meeting" : "meetings"} below the minimum`;
}

/** Courses ordered from the smallest allowance, for "closest to the limit". */
export function byRisk<T extends { risk: AttendanceRisk }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      a.risk.allowance - b.risk.allowance ||
      (a.risk.rate ?? 100) - (b.risk.rate ?? 100),
  );
}
