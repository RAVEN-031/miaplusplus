import { describe, expect, it } from "vitest";
import type { AgendaEvent } from "../data";
import {
  checkedIn,
  checkInModes,
  cleanCode,
  isLiveEvent,
  openForCheckIn,
  startedAt,
  type LiveClass,
} from "./checkin";

const live = (extra: Partial<LiveClass> = {}): LiveClass => ({
  id_tm_kuliah: 9123,
  id_kelas: 77,
  nama_mk: "Jaringan Komputer",
  nama_mk_en: "Computer Networks",
  kelas: "A",
  kode_mk: "EF234302",
  jenis_tm: "H",
  status: "sedang_berlangsung",
  hadir_mhs: null,
  tm_mulai: "2026-12-02 07:31:00",
  ...extra,
});

describe("check-in", () => {
  it("is open only while the meeting runs and nothing is recorded", () => {
    expect(openForCheckIn(live())).toBe(true);
    expect(openForCheckIn(live({ hadir_mhs: "H" }))).toBe(false);
    expect(openForCheckIn(live({ status: "belum_dimulai" }))).toBe(false);
    expect(openForCheckIn(live({ id_tm_kuliah: null }))).toBe(false);
    expect(openForCheckIn(null)).toBe(false);
    expect(checkedIn(live({ hadir_mhs: "H" }))).toBe(true);
    expect(checkedIn(live({ hadir_mhs: "H", status: "selesai" }))).toBe(false);
  });

  it("offers the modes MIA's form allows", () => {
    expect(checkInModes("L")).toEqual(["L"]);
    expect(checkInModes("D")).toEqual(["D"]);
    expect(checkInModes("H")).toEqual(["L", "D"]);
    expect(checkInModes(null)).toEqual(["L", "D"]);
  });

  it("keeps six digits from typed or pasted text", () => {
    expect(cleanCode(" 042 133 ")).toBe("042133");
    expect(cleanCode("12-34-56-78")).toBe("123456");
    expect(cleanCode("abc")).toBe("");
  });

  it("reads the start time from a time or a timestamp", () => {
    expect(startedAt(live())).toBe("07:31");
    expect(startedAt(live({ tm_mulai: "08:05" }))).toBe("08:05");
    expect(startedAt(live({ tm_mulai: null }))).toBeNull();
  });

  it("finds the timetable class by code and letter, else by name", () => {
    const event: AgendaEvent = {
      id: "x",
      kind: "class",
      title: "Computer Networks",
      course: "EF234302 class A",
      date: "2026-12-02",
      time: "07:30",
      courseCode: "EF234302",
      classLetter: "A",
    };
    expect(isLiveEvent(event, live())).toBe(true);
    expect(isLiveEvent({ ...event, classLetter: "B" }, live())).toBe(false);
    expect(
      isLiveEvent({ ...event, courseCode: undefined }, live({ kode_mk: null })),
    ).toBe(true);
    // MIA's timetable names classes in Indonesian.
    expect(
      isLiveEvent(
        { ...event, title: "Jaringan Komputer ", courseCode: undefined },
        live({ kode_mk: null }),
      ),
    ).toBe(true);
  });
});
