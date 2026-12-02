import { describe, expect, it } from "vitest";
import type { TranscriptCourse } from "../data";
import {
  average,
  bySemester,
  distribution,
  gradedCourses,
  impact,
  retakeIpk,
} from "./transcript";

const row = (
  code: string,
  sks: number,
  letter: string,
  points: number | null,
  smt: string,
): TranscriptCourse => ({
  kode_mk: `${code}  `,
  nama: code,
  nama_en: null,
  sks,
  nilai_huruf: letter,
  nilai_angka: points,
  semester: `Sem ${smt}`,
  id_smt: smt,
  id_tahap_kuliah: 2,
});

const courses = gradedCourses([
  row("A1", 4, "A", 4, "20231"),
  row("B1", 2, "C", 2, "20231"),
  row("C1", 3, "AB", null, "20232"),
  row("Z0", 0, "A", 4, "20232"),
  row("X9", 3, "", null, "20232"),
]);

describe("transcript", () => {
  it("keeps courses with SKS and a known grade", () => {
    expect(courses.map((c) => c.code)).toEqual(["A1", "B1", "C1"]);
    // A missing nilai_angka falls back to the letter.
    expect(courses[2].points).toBe(3.5);
  });

  it("weights averages by SKS", () => {
    // (16 + 4 + 10.5) / 9 = 3.39
    expect(average(courses)).toBe(3.39);
    expect(average([])).toBeNull();
  });

  it("groups semesters with their IPS", () => {
    const groups = bySemester(courses);
    expect(groups.map((g) => [g.id, g.sks, g.ips])).toEqual([
      ["20231", 6, 3.33],
      ["20232", 3, 3.5],
    ]);
  });

  it("ranks the courses that pulled the IPK down first", () => {
    const ranked = impact(courses);
    expect(ranked[0].course.code).toBe("B1");
    expect(ranked[0].change).toBeLessThan(0);
    expect(ranked.at(-1)?.course.code).toBe("A1");
  });

  it("counts letters", () => {
    expect(distribution(courses)).toEqual([
      { letter: "A", count: 1, sks: 4 },
      { letter: "AB", count: 1, sks: 3 },
      { letter: "C", count: 1, sks: 2 },
    ]);
  });

  it("replaces retaken grades", () => {
    // B1 from C to A: (16 + 8 + 10.5) / 9 = 3.83
    expect(retakeIpk(courses, new Map([["B1", "A"]]))).toBe(3.83);
    expect(retakeIpk(courses, new Map([["B1", "??"]]))).toBe(3.39);
  });
});
