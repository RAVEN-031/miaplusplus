import { courseKey } from "../../components/course/key";
import type { AgendaEvent, ClassroomCourse } from "../data";

/** Letters and digits only, upper case: "EF234301-A" → "EF234301A". */
const compact = (text: string | null | undefined) =>
  (text ?? "").toUpperCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Words of a course's names, upper case, for spotting its class letter. */
const words = (course: ClassroomCourse) =>
  new Set(
    [course.name, course.shortName, course.idNumber]
      .join(" ")
      .toUpperCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean),
  );

/** One course from several: the one naming the class letter, or the only one. */
function pick(
  found: ClassroomCourse[],
  letter: string | undefined,
): ClassroomCourse | undefined {
  if (found.length <= 1) return found[0];
  const wanted = letter?.trim().toUpperCase();
  const named = wanted
    ? found.filter((course) => words(course).has(wanted))
    : [];
  return named.length === 1 ? named[0] : undefined;
}

/**
 * The Classroom course of a MIA class: by its course code in Classroom's
 * short name, id number or full name first, then by the same course name.
 * Undefined when nothing, or nothing unambiguous, matches.
 */
export function classroomCourseFor(
  event: Pick<AgendaEvent, "title" | "courseCode" | "classLetter">,
  courses: ClassroomCourse[],
): ClassroomCourse | undefined {
  const code = compact(event.courseCode);
  if (code.length >= 4) {
    const byCode = courses.filter((course) =>
      [course.shortName, course.idNumber, course.name].some((text) =>
        compact(text).includes(code),
      ),
    );
    if (byCode.length) return pick(byCode, event.classLetter);
  }
  const key = courseKey(event.title);
  if (!key) return;
  return pick(
    courses.filter((course) => courseKey(course.name) === key),
    event.classLetter,
  );
}
