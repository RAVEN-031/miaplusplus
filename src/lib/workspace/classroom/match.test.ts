import { describe, expect, it } from "vitest";
import type { ClassroomCourse } from "../data";
import { classroomCourseFor } from "./match";

const course = (
  id: number,
  name: string,
  shortName: string | null = null,
): ClassroomCourse => ({
  id,
  name,
  shortName,
  idNumber: null,
  url: `https://classroom.its.ac.id/course/view.php?id=${id}`,
});

const courses = [
  course(10, "Rekayasa Perangkat Lunak (A)", "EF234301-A"),
  course(11, "Rekayasa Perangkat Lunak (B)", "EF234301-B"),
  course(12, "Jaringan Komputer", "EF234302"),
  course(13, "Kewarganegaraan"),
];

describe("classroomCourseFor", () => {
  it("finds the course by its code and class letter", () => {
    expect(
      classroomCourseFor(
        {
          title: "Software Engineering",
          courseCode: "EF234301",
          classLetter: "B",
        },
        courses,
      )?.id,
    ).toBe(11);
  });

  it("takes the only course with the code", () => {
    expect(
      classroomCourseFor(
        {
          title: "Computer Networks",
          courseCode: "EF234302",
          classLetter: "A",
        },
        courses,
      )?.id,
    ).toBe(12);
  });

  it("falls back to the same course name", () => {
    expect(
      classroomCourseFor(
        { title: "Kewarganegaraan", courseCode: "UG234999", classLetter: "D" },
        courses,
      )?.id,
    ).toBe(13);
  });

  it("gives nothing when the match is ambiguous or missing", () => {
    expect(
      classroomCourseFor(
        {
          title: "Software Engineering",
          courseCode: "EF234301",
          classLetter: "C",
        },
        courses,
      ),
    ).toBeUndefined();
    expect(
      classroomCourseFor(
        { title: "Data Mining", courseCode: "EF999999" },
        courses,
      ),
    ).toBeUndefined();
  });
});
