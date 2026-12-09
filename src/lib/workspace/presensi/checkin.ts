import { courseKey } from "../../components/course/key";
import { eventTimestamp, type AgendaEvent } from "../data";
import { endTimestamp } from "../format";
import { classTitle, localizedName } from "../classroom/course-names";
import { translate, type Language, type Message } from "../../i18n/messages";

/** The class Presensi's dashboard highlights, as `mia_get_live_class` reads it. */
export type LiveClass = {
  id_tm_kuliah: string | number | null;
  id_kelas: string | number | null;
  nama_mk: string | null;
  nama_mk_en: string | null;
  kelas: string | null;
  kode_mk: string | null;
  /** "L" offline, "D" online, anything else hybrid. */
  jenis_tm: string | null;
  /** akan_datang, belum_dimulai, sedang_berlangsung, selesai or terlewat. */
  status: string | null;
  /** The student's recorded attendance; null until they check in. */
  hadir_mhs: unknown;
  tm_mulai: unknown;
};

/** How the student attends: "L" in the room, "D" online. */
export type CheckInMode = "L" | "D";

export const modeLabels: Record<CheckInMode, Message> = {
  L: "In the room",
  D: "Online",
};

/** MIA offers check-in only while the meeting runs and nothing is recorded. */
export function openForCheckIn(live: LiveClass | null | undefined): boolean {
  return (
    !!live &&
    live.id_tm_kuliah != null &&
    live.status === "sedang_berlangsung" &&
    live.hadir_mhs == null
  );
}

/** Checked in to the meeting that is still running. */
export function checkedIn(live: LiveClass | null | undefined): boolean {
  return (
    !!live && live.status === "sedang_berlangsung" && live.hadir_mhs != null
  );
}

/** The modes MIA's form allows for the meeting's type. */
export function checkInModes(jenisTm: string | null): CheckInMode[] {
  if (jenisTm === "L") return ["L"];
  if (jenisTm === "D") return ["D"];
  return ["L", "D"];
}

export function liveTitle(
  live: LiveClass,
  language: Language = "id",
  includeSection = false,
): string {
  const name = localizedName(
    language,
    live.nama_mk,
    live.nama_mk_en,
    translate(language, "Your class"),
  );
  return includeSection ? classTitle(name, live.kelas) : name;
}

/** "HH:MM" from whatever MIA sends as the start (a time or a timestamp). */
export function startedAt(live: LiveClass): string | null {
  if (typeof live.tm_mulai !== "string") return null;
  return live.tm_mulai.match(/\b(\d{2}):(\d{2})/)?.[0] ?? null;
}

/** A 6-digit code from typed or pasted text, as MIA requires. */
export function cleanCode(text: string): string {
  return text.replace(/\D/g, "").slice(0, 6);
}

/** Whether a timetable class is the meeting MIA has live. */
export function isLiveEvent(event: AgendaEvent, live: LiveClass): boolean {
  if (event.kind !== "class") return false;
  if (event.courseCode && live.kode_mk) {
    return (
      event.courseCode === live.kode_mk &&
      (!event.classLetter || !live.kelas || event.classLetter === live.kelas)
    );
  }
  const key = courseKey(event.title);
  return (
    !!key &&
    [live.nama_mk, live.nama_mk_en].some(
      (name) => courseKey(name ?? "") === key,
    )
  );
}

const classPollMargin = 10 * 60_000;

/**
 * Whether MIA++ should poll `/api/presensi/dashboard` for an open check-in:
 * only while a scheduled class is within 10 minutes of running, and not once
 * the student has already checked in to every class in that window.
 */
export function shouldPollLiveClass(
  events: AgendaEvent[],
  today: string,
  now: number,
  live: LiveClass | null | undefined,
): boolean {
  const active = events.filter(
    (event) =>
      event.kind === "class" &&
      event.date === today &&
      eventTimestamp(event) - classPollMargin <= now &&
      now <= endTimestamp(event) + classPollMargin,
  );
  if (!active.length) return false;
  if (checkedIn(live) && active.every((event) => isLiveEvent(event, live!))) {
    return false;
  }
  return true;
}
