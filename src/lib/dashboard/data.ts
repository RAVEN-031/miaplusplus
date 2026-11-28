export type AgendaEvent = {
  id: string;
  kind: "class" | "deadline";
  title: string;
  course: string;
  date: string;
  time: string;
  endTime?: string;
  location?: string;
  description?: string;
  url?: string;
  timestamp?: number;
};

export type ClassroomTimeline = {
  assignments: {
    id: number;
    title: string;
    course: string;
    dueAt: number;
    url: string;
  }[];
  from: number;
  through: number;
  refreshedAt: number;
};

type ServiceResult<T> = { Ok: T } | { Err: string };

type MiaSlot = {
  nama_hari_en: string | null;
  nama_hari: string | null;
  tanggal: string | null;
  jam_mulai: string | null;
  jam_selesai: string | null;
  kode_ruang: string | null;
};

export type MiaCourse = {
  nama_mk: string;
  kode_mk: string;
  kelas: string;
  jadwal_berulang: MiaSlot[];
  jadwal_khusus: MiaSlot[];
};

export type MiaProgress = {
  ipk: number | null;
  sks_lulus: number | null;
  sks_tempuh: number | null;
};

export type MiaDashboard = {
  schedule: ServiceResult<MiaCourse[]>;
  progress: ServiceResult<MiaProgress | null>;
};

export function jakartaToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

// Calendar arithmetic uses UTC; event times are always in Jakarta (WIB).
export function addDays(date: string, amount: number): string {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + amount);
  return next.toISOString().slice(0, 10);
}

export function mondayOf(date: string): string {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}

export function formatDay(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

export function eventTimestamp(event: AgendaEvent): number {
  return event.timestamp ?? Date.parse(`${event.date}T${event.time}:00+07:00`);
}

export function formatJakartaTime(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function assignmentEvents(timeline: ClassroomTimeline): AgendaEvent[] {
  return timeline.assignments.map(({ id, title, course, dueAt, url }) => {
    const due = new Date(dueAt * 1000);
    return {
      id: `classroom-${id}`,
      kind: "deadline",
      title,
      course,
      date: jakartaToday(due),
      time: formatJakartaTime(due),
      url,
      timestamp: due.getTime(),
    };
  });
}

const weekdays = [
  ["monday", "senin"],
  ["tuesday", "selasa"],
  ["wednesday", "rabu"],
  ["thursday", "kamis"],
  ["friday", "jumat", "jum'at"],
  ["saturday", "sabtu"],
  ["sunday", "minggu", "ahad"],
];

const months = [
  ["january", "januari"],
  ["february", "februari"],
  ["march", "maret"],
  ["april"],
  ["may", "mei"],
  ["june", "juni"],
  ["july", "juli"],
  ["august", "agustus"],
  ["september"],
  ["october", "oktober"],
  ["november"],
  ["december", "desember"],
];

function miaDate(value: string | null) {
  const text = value?.trim() ?? "";
  let date = text.match(/^\d{4}-\d{2}-\d{2}(?=$|[ T])/)?.[0];
  if (!date) {
    const numeric = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    const named = text.match(/^(?:[\p{L}]+,? )?(\d{1,2}) (\p{L}+) (\d{4})$/u);
    const parts = numeric ?? named;
    if (!parts) return;
    const month = numeric
      ? Number(parts[2])
      : months.findIndex((names) => names.includes(parts[2].toLowerCase())) + 1;
    date = `${parts[3]}-${String(month).padStart(2, "0")}-${parts[1].padStart(2, "0")}`;
  }
  const parsed = new Date(`${date}T12:00:00Z`);
  if (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().startsWith(date)
  )
    return date;
}

function miaTime(value: string | null) {
  const match = value
    ?.trim()
    .match(/^([01]?\d|2[0-3])[:.]([0-5]\d)(?::[0-5]\d)?$/);
  if (match) return `${match[1].padStart(2, "0")}:${match[2]}`;
}

export function classEvents(
  courses: MiaCourse[],
  today: string,
): AgendaEvent[] {
  const monday = mondayOf(today);
  const events: AgendaEvent[] = [];
  for (const course of courses) {
    const specialStarts = new Set(
      course.jadwal_khusus.map(
        (slot) => `${miaDate(slot.tanggal)}T${miaTime(slot.jam_mulai)}`,
      ),
    );
    for (const [kind, slots] of [
      ["dated", course.jadwal_khusus],
      ["recurring", course.jadwal_berulang],
    ] as const) {
      slots.forEach((slot, index) => {
        const weekday = weekdays.findIndex(
          (names) =>
            names.includes(slot.nama_hari_en?.trim().toLowerCase() ?? "") ||
            names.includes(slot.nama_hari?.trim().toLowerCase() ?? ""),
        );
        const date =
          kind === "dated"
            ? miaDate(slot.tanggal)
            : weekday >= 0
              ? addDays(monday, weekday)
              : undefined;
        const time = miaTime(slot.jam_mulai);
        const endTime = miaTime(slot.jam_selesai);
        if (
          !date ||
          !time ||
          (kind === "recurring" && specialStarts.has(`${date}T${time}`))
        )
          return;
        events.push({
          id: `mia-${course.kode_mk}-${course.kelas}-${kind}-${index}`,
          kind: "class",
          title: course.nama_mk,
          course: [course.kode_mk, course.kelas].filter(Boolean).join(" · "),
          date,
          time,
          endTime,
          location: slot.kode_ruang || undefined,
          url: "https://mia.its.ac.id/presensi/jadwal-perkuliahan",
          description:
            kind === "recurring"
              ? "Regular timetable from MIA. Check MIA for changes."
              : undefined,
        });
      });
    }
  }
  return events;
}

export const itsApps = [
  {
    name: "Portal",
    detail: "Your ITS services",
    url: "https://portal.its.ac.id/",
  },
  {
    name: "MIA",
    detail: "Academics & study plan",
    url: "https://mia.its.ac.id/",
  },
  {
    name: "Classroom",
    detail: "Courses & assignments",
    url: "https://classroom.its.ac.id/",
  },
  {
    name: "Kemahasiswaan",
    detail: "Activities & SKEM",
    url: "https://kemahasiswaan.its.ac.id/",
  },
] as const;

export const academicSample = {
  ipk: "3.65",
  earnedSks: 108,
  takenSks: 129,
  skemStatus: "In progress",
  skemCredits: "112.50",
  ipSkem: "3.20",
};

export function createSampleEvents(today: string): AgendaEvent[] {
  const monday = mondayOf(today);
  const classes = [
    {
      offset: 0,
      course: "Rekayasa Perangkat Lunak",
      time: "08:00",
      endTime: "10:30",
      location: "IF · Room 201",
    },
    {
      offset: 1,
      course: "Jaringan Komputer",
      time: "10:00",
      endTime: "12:30",
      location: "IF · Room 102",
    },
    {
      offset: 2,
      course: "Interaksi Manusia dan Komputer",
      time: "09:00",
      endTime: "11:30",
      location: "IF · Room 203",
    },
    {
      offset: 3,
      course: "Manajemen Proyek Perangkat Lunak",
      time: "13:00",
      endTime: "15:30",
      location: "IF · Room 201",
    },
    {
      offset: 4,
      course: "Keamanan Informasi",
      time: "08:00",
      endTime: "10:30",
      location: "IF · Room 102",
    },
  ];
  const deadlines = [
    {
      offset: -1,
      title: "Network analysis report",
      course: "Jaringan Komputer",
      description:
        "Review the packet capture and prepare a short analysis of the network traffic.",
    },
    {
      offset: 0,
      title: "Usability study proposal",
      course: "Interaksi Manusia dan Komputer",
      description:
        "Outline your research question, participant criteria, and usability testing plan.",
    },
    {
      offset: 2,
      title: "Sprint review & documentation",
      course: "Rekayasa Perangkat Lunak",
      description:
        "Prepare the sprint review, update the project documentation, and summarize your team's progress.",
    },
    {
      offset: 5,
      title: "Project risk assessment",
      course: "Manajemen Proyek Perangkat Lunak",
      description:
        "Identify project risks and describe the mitigation plan for each risk.",
    },
  ];
  return [
    ...[
      ...classes,
      ...classes.map((item) => ({ ...item, offset: item.offset + 7 })),
    ].map((item, index): AgendaEvent => ({
      ...item,
      id: `class-${index}`,
      kind: "class",
      title: item.course,
      date: addDays(monday, item.offset),
      description:
        "Sample on-campus class. Check MIA for your actual schedule and room information.",
    })),
    ...deadlines.map((item, index): AgendaEvent => ({
      ...item,
      id: `deadline-${index}`,
      kind: "deadline",
      date: addDays(today, item.offset),
      time: "23:59",
    })),
  ].sort((a, b) => eventTimestamp(a) - eventTimestamp(b));
}
