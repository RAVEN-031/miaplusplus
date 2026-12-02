import type { TranscriptCourse } from "../data";

/** ITS letter grades and their grade points. */
export const gradePoints: Record<string, number> = {
  A: 4,
  AB: 3.5,
  B: 3,
  BC: 2.5,
  C: 2,
  D: 1,
  E: 0,
};
export const gradeLetters = Object.keys(gradePoints);

export type GradedCourse = {
  code: string;
  name: string;
  sks: number;
  letter: string;
  points: number;
  semester: string;
  semesterId: string;
};

/** Courses with usable SKS and points, cleaned of MIA's padding. */
export function gradedCourses(rows: TranscriptCourse[]): GradedCourse[] {
  const out: GradedCourse[] = [];
  for (const row of rows) {
    const letter = row.nilai_huruf?.trim().toUpperCase() ?? "";
    const points = row.nilai_angka ?? gradePoints[letter];
    if (!row.sks || row.sks <= 0 || points == null || points < 0 || points > 4)
      continue;
    out.push({
      code: row.kode_mk?.trim() ?? "",
      name: (row.nama_en || row.nama || row.kode_mk || "Course").trim(),
      sks: row.sks,
      letter,
      points,
      semester: row.semester?.trim() || "Semester",
      semesterId: String(row.id_smt ?? row.semester ?? ""),
    });
  }
  return out;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** SKS-weighted grade point average. */
export function average(courses: GradedCourse[]): number | null {
  const sks = courses.reduce((sum, c) => sum + c.sks, 0);
  if (!sks) return null;
  return round2(courses.reduce((sum, c) => sum + c.sks * c.points, 0) / sks);
}

export type SemesterGroup = {
  id: string;
  label: string;
  courses: GradedCourse[];
  sks: number;
  ips: number | null;
};

/** Courses grouped by the semester they were counted in, oldest first. */
export function bySemester(courses: GradedCourse[]): SemesterGroup[] {
  const groups = new Map<string, SemesterGroup>();
  for (const course of courses) {
    const group = groups.get(course.semesterId) ?? {
      id: course.semesterId,
      label: course.semester,
      courses: [],
      sks: 0,
      ips: null,
    };
    group.courses.push(course);
    group.sks += course.sks;
    groups.set(course.semesterId, group);
  }
  return [...groups.values()]
    .map((group) => ({ ...group, ips: average(group.courses) }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * How much each course moved the overall average: the IPK change if that
 * course had been graded at the average instead. Negative pulled it down.
 */
export function impact(courses: GradedCourse[]) {
  const ipk = average(courses);
  const sks = courses.reduce((sum, c) => sum + c.sks, 0);
  if (ipk == null || !sks) return [];
  return courses
    .map((course) => ({
      course,
      change: round2(((course.points - ipk) * course.sks) / sks),
    }))
    .sort((a, b) => a.change - b.change);
}

/** Letter grades and how many SKS each covers. */
export function distribution(courses: GradedCourse[]) {
  return gradeLetters
    .map((letter) => ({
      letter,
      count: courses.filter((c) => c.letter === letter).length,
      sks: courses
        .filter((c) => c.letter === letter)
        .reduce((sum, c) => sum + c.sks, 0),
    }))
    .filter((item) => item.count);
}

/**
 * The IPK after retaking courses: each retaken course's grade is replaced,
 * as ITS counts the latest attempt. SKS stay the same.
 */
export function retakeIpk(
  courses: GradedCourse[],
  retakes: Map<string, string>,
): number | null {
  return average(
    courses.map((course) => {
      const letter = retakes.get(course.code);
      return letter && letter in gradePoints
        ? { ...course, letter, points: gradePoints[letter] }
        : course;
    }),
  );
}
