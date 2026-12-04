import { courseKey } from "../../components/course/key";
import { translate, type Language, type Message } from "../../i18n/messages";
import { localizedName } from "../classroom/course-names";
import {
  addDays,
  miaDate,
  miaTime,
  mondayOf,
  type AgendaEvent,
  type AttendanceCourse,
  type Meeting,
  type MiaCourse,
} from "../data";

/** One class's Presensi entry: its meetings and the lecturers' plan. */
export type CoursePresensi = {
  course: AttendanceCourse;
  meetings: Meeting[] | null;
  planned?: number;
};

/** Lecture weeks in an ITS semester, used only when MIA gives no plan. */
const semesterWeeks = 16;

const attendanceText: Record<string, Message> = {
  H: "Present",
  I: "Excused",
  S: "Sick",
  A: "Absent",
};

const sameName = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** The Presensi class for a timetable course: same course name, and the
 *  same class letter when more than one class shares the name. */
export function matchPresensi(
  course: MiaCourse,
  presensi: CoursePresensi[],
): CoursePresensi | undefined {
  const key = courseKey(course.nama_mk);
  const named = presensi.filter(
    (item) => courseKey(item.course.nama_mk) === key,
  );
  return (
    named.find((item) => sameName(item.course.nama_kelas, course.kelas)) ??
    (named.length === 1 ? named[0] : undefined)
  );
}

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

/**
 * Classes for the whole semester. `current` is MIA's timetable placed on
 * this week (with its dated changes), as `classEvents` gives it.
 *
 * Earlier weeks come from Presensi, as the meetings really happened (moved
 * classes, missed weeks, attendance). Later weeks repeat the weekly
 * timetable for the meetings still planned. A course Presensi does not
 * know repeats its timetable over the semester instead.
 *
 * `presensi` is null until Presensi has loaded; earlier weeks stay empty
 * until then rather than showing a guess that changes.
 */
export function semesterClasses({
  courses,
  current,
  presensi,
  today,
  teachingWeek,
  language,
}: {
  courses: MiaCourse[];
  current: AgendaEvent[];
  presensi: CoursePresensi[] | null;
  today: string;
  teachingWeek: number | null;
  language?: Language;
}): AgendaEvent[] {
  const monday = mondayOf(today);
  const nextMonday = addDays(monday, 7);
  const past: AgendaEvent[] = [];
  const future: AgendaEvent[] = [];
  /** Lecture weeks before and after this one, when MIA reports the week. */
  const weeksBefore = teachingWeek && teachingWeek > 0 ? teachingWeek - 1 : 0;
  // Unknown week (not loaded): still look one week ahead, so Today finds
  // Monday on a Sunday. Outside the lecture period (week 0): nothing.
  const weeksAfter =
    teachingWeek == null
      ? 1
      : teachingWeek > 0
        ? Math.max(0, semesterWeeks - teachingWeek)
        : 0;

  for (const course of courses) {
    const prefix = `mia-${course.kode_mk}-${course.kelas}-`;
    const slots = current.filter(
      (event) =>
        event.id.startsWith(`${prefix}recurring-`) &&
        mondayOf(event.date) === monday,
    );
    const sample = current.find((event) => event.id.startsWith(prefix));
    const match = presensi ? matchPresensi(course, presensi) : undefined;
    const meetings = match?.meetings ?? null;

    // Earlier weeks.
    if (meetings) {
      meetings.forEach((meeting, index) => {
        const date = miaDate(meeting.tanggal);
        if (!date || date >= monday) return;
        const slot = slots.find((item) => weekday(item.date) === weekday(date));
        const time = miaTime(meeting.jam_mulai) ?? slot?.time;
        if (!time) return;
        const endTime = miaTime(meeting.jam_selesai) ?? slot?.endTime;
        const number = meeting.pertemuan_ke ?? index + 1;
        const status = meeting.jenis_hadir
          ? attendanceText[meeting.jenis_hadir]
          : undefined;
        const topic = localizedName(
          language ?? "id",
          meeting.topik_kuliah,
          meeting.topik_kuliah_en,
        );
        past.push({
          id: `${prefix}meeting-${number}-${index}`,
          kind: "class",
          title: course.nama_mk,
          course: sample?.course ?? course.kode_mk,
          courseCode: course.kode_mk,
          classLetter: course.kelas,
          date,
          time,
          endTime,
          location: meeting.ruangan?.trim() || slot?.location,
          lecturers: meeting.dosen?.trim()
            ? [meeting.dosen.trim()]
            : sample?.lecturers,
          url: match
            ? `https://mia.its.ac.id/presensi/detail?id_kelas=${encodeURIComponent(String(match.course.id_kelas))}&is_riwayat=1`
            : sample?.url,
          description:
            translate(language ?? "en", "Meeting {number}: {status}.", {
              number,
              status: translate(language ?? "en", status ?? "Not recorded"),
            }) + (topic ? ` ${topic}` : ""),
        });
      });
    } else if (presensi) {
      for (let week = 1; week <= weeksBefore; week++)
        for (const slot of slots)
          past.push({
            ...slot,
            id: `${slot.id}-w-${week}`,
            date: addDays(slot.date, -7 * week),
          });
    }

    // Later weeks: the meetings still planned, or the rest of the semester.
    let remaining = weeksAfter;
    if (meetings) {
      const planned = Math.max(match?.planned ?? 0, meetings.length);
      const held = meetings.filter((meeting) => {
        const date = miaDate(meeting.tanggal);
        return date ? date < nextMonday : !!meeting.jenis_hadir;
      }).length;
      if (planned) remaining = Math.max(0, planned - held);
    }
    for (let week = 1; week <= remaining; week++)
      for (const slot of slots)
        future.push({
          ...slot,
          id: `${slot.id}-w${week}`,
          date: addDays(slot.date, 7 * week),
        });
  }

  // A dated change in MIA's timetable replaces the regular class at the same
  // start; a Presensi meeting stands for a dated change in an earlier week.
  const seen = new Set<string>();
  return [...past, ...current, ...future]
    .filter((event) => {
      const key = `${event.course}|${event.date}|${event.time}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
}
