import {
  academicSample,
  ipsSample,
  type MiaProgress,
  type StudyTerm,
} from "../data";

export const ipkMaximum = 4;
/** The common ITS bachelor's credit load, used as the SKS reference. */
export const creditTarget = 144;

export type IpsPoint = { term: number; ips: number };

/** IPK, earned SKS and IPS points from MIA, or the sample. */
export function academicRecord(
  demo: boolean,
  progress: MiaProgress | null,
  history: StudyTerm[] | undefined,
) {
  const rawIpk = demo ? academicSample.ipk : progress?.ipk;
  const ipk =
    rawIpk != null && rawIpk >= 0 && rawIpk <= ipkMaximum ? rawIpk : null;
  const rawSks = demo ? academicSample.earnedSks : progress?.sks_lulus;
  const earned =
    rawSks != null && Number.isFinite(rawSks) && rawSks >= 0 ? rawSks : null;
  const taken = demo ? 114 : (progress?.sks_tempuh ?? null);
  const grades = new Map<number, number>();
  if (demo) ipsSample.forEach((ips, index) => grades.set(index + 1, ips));
  else
    for (const { semester_tempuh: term, ips } of history ?? [])
      if (
        term != null &&
        Number.isInteger(term) &&
        term > 0 &&
        ips != null &&
        ips >= 0 &&
        ips <= ipkMaximum
      )
        grades.set(term, ips);
  const points: IpsPoint[] = [...grades]
    .sort(([a], [b]) => a - b)
    .map(([term, ips]) => ({ term, ips }));
  return { ipk, earned, taken, points };
}

/** The difference between two grades to two decimals, without float noise. */
export function gradeChange(from: number, to: number): number {
  return Math.round((to - from) * 100) / 100;
}

/** "+0.20", "−0.11" or "0.00", with a true minus sign. */
export function signedGrade(value: number): string {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(2)}`;
}

/** The latest semester against the one before it, the best (most recent on
 *  a tie) and the lowest. */
export function ipsSummary(points: IpsPoint[]) {
  if (!points.length) return null;
  const latest = points[points.length - 1];
  const previous = points.length > 1 ? points[points.length - 2] : null;
  let best = points[0];
  let lowest = points[0];
  for (const point of points) {
    if (point.ips >= best.ips) best = point;
    if (point.ips < lowest.ips) lowest = point;
  }
  return {
    latest,
    previous,
    change: previous ? gradeChange(previous.ips, latest.ips) : null,
    best,
    lowest,
  };
}

export type Graduation = {
  earned: number;
  target: number;
  remaining: number;
  /** Semesters with a recorded IPS, used as the pace sample. */
  semesters: number;
  /** Mean SKS earned per completed semester, or null without history. */
  pace: number | null;
  /** Semesters still needed at the current pace. */
  semestersLeft: number | null;
  /** The semester number the student is projected to finish in. */
  finishSemester: number | null;
};

/** Progress toward the SKS needed to graduate, and a projection at the
 *  student's own pace so far. */
export function graduation(
  earned: number,
  target: number,
  completedSemesters: number,
): Graduation {
  const remaining = Math.max(0, target - earned);
  const pace =
    completedSemesters > 0 && earned > 0 ? earned / completedSemesters : null;
  const semestersLeft =
    remaining === 0 ? 0 : pace ? Math.ceil(remaining / pace) : null;
  return {
    earned,
    target,
    remaining,
    semesters: completedSemesters,
    pace: pace == null ? null : Math.round(pace * 10) / 10,
    semestersLeft,
    finishSemester:
      semestersLeft == null ? null : completedSemesters + semestersLeft,
  };
}

export type IpsRequirement =
  | { kind: "reached" }
  | { kind: "possible"; ips: number }
  | { kind: "out_of_reach"; best: number };

/**
 * The average IPS needed over the remaining SKS to finish with `targetIpk`.
 * IPK is weighted by SKS, so the target total grade points are
 * `targetIpk × (earned + remaining)`.
 */
export function requiredIps(
  ipk: number,
  earned: number,
  targetIpk: number,
  remaining: number,
): IpsRequirement {
  if (remaining <= 0 || earned < 0) {
    return ipk >= targetIpk
      ? { kind: "reached" }
      : { kind: "out_of_reach", best: ipk };
  }
  const needed = (targetIpk * (earned + remaining) - ipk * earned) / remaining;
  if (needed <= 0) return { kind: "reached" };
  if (needed > ipkMaximum) {
    const best = (ipk * earned + ipkMaximum * remaining) / (earned + remaining);
    return { kind: "out_of_reach", best: Math.floor(best * 100) / 100 };
  }
  // Round away float noise first so an exact 3.60 is not ceiled to 3.61.
  const cents = Math.ceil(Math.round(needed * 1e6) / 1e4);
  return { kind: "possible", ips: cents / 100 };
}
