/** The Classroom activity behind a deadline. */
export type ActivityKind =
  "assign" | "quiz" | "forum" | "lesson" | "workshop" | "other";

/** The student's own submission, read from the assignment page. */
export type Submission =
  | "submitted"
  | "draft"
  | "not_submitted"
  | "nothing_to_submit"
  | "unknown"
  | "not_applicable";

export type AgendaEvent = {
  id: string;
  kind: "class" | "deadline";
  activity?: ActivityKind;
  submission?: Submission;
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
  deadlines: {
    id: number;
    title: string;
    course: string;
    dueAt: number;
    url: string;
    kind: ActivityKind;
    submission: Submission;
  }[];
  from: number;
  through: number;
  refreshedAt: number;
  /** False when finished work could not be listed. */
  complete: boolean;
};

export type ClassroomGrades = {
  courses: { courseId: number; course: string; grade: string | null }[];
};

export type GradeItem = {
  name: string;
  group: boolean;
  grade: string | null;
  range: string | null;
  percentage: string | null;
  weight: string | null;
  feedback: string | null;
};

export type CourseGradeItems = { items: GradeItem[] };

export type Announcement = {
  id: number;
  title: string;
  course: string;
  url: string;
  postedAt: string | null;
};

export type ClassroomAnnouncements = {
  posts: Announcement[];
  coursesChecked: number;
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
  history?: ServiceResult<StudyTerm[]>;
  teaching_week?: number | null;
};

export type StudyTerm = {
  semester_tempuh: number | null;
  ips: number | null;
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

/** Minutes since midnight for an "HH:MM" string. */
export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export type AxisRange = { start: number; end: number };

/** Whole-hour window that fits every class; 07:00–18:00 at minimum. */
export function axisRange(events: AgendaEvent[]): AxisRange {
  let start = 7 * 60;
  let end = 18 * 60;
  for (const event of events) {
    if (event.kind !== "class") continue;
    const from = minutesOf(event.time);
    const to = event.endTime ? minutesOf(event.endTime) : from + 50;
    start = Math.min(start, Math.floor(from / 60) * 60);
    end = Math.max(end, Math.ceil(to / 60) * 60);
  }
  return { start, end: Math.min(end, 24 * 60) };
}

export type PlacedEvent = {
  event: AgendaEvent;
  start: number;
  end: number;
  lane: number;
  lanes: number;
};

/** Place classes on the time axis, splitting overlapping ones into lanes. */
export function layoutLanes(events: AgendaEvent[]): PlacedEvent[] {
  const placed = events
    .filter((event) => event.kind === "class")
    .map((event) => {
      const start = minutesOf(event.time);
      const end = event.endTime ? minutesOf(event.endTime) : start + 50;
      return {
        event,
        start,
        end: Math.max(end, start + 30),
        lane: 0,
        lanes: 1,
      };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let cluster: PlacedEvent[] = [];
  let clusterEnd = -1;
  const close = () => {
    const lanes = Math.max(1, ...cluster.map((item) => item.lane + 1));
    for (const item of cluster) item.lanes = lanes;
    cluster = [];
  };
  for (const item of placed) {
    if (item.start >= clusterEnd) close();
    const taken = new Set(
      cluster.filter((other) => other.end > item.start).map((o) => o.lane),
    );
    while (taken.has(item.lane)) item.lane++;
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  close();
  return placed;
}

export function assignmentEvents(timeline: ClassroomTimeline): AgendaEvent[] {
  return timeline.deadlines.map(
    ({ id, title, course, dueAt, url, kind, submission }) => {
      const due = new Date(dueAt * 1000);
      return {
        id: `classroom-${id}`,
        kind: "deadline",
        activity: kind,
        submission,
        title,
        course,
        date: jakartaToday(due),
        time: formatJakartaTime(due),
        url,
        timestamp: due.getTime(),
      };
    },
  );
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
          course: course.kelas
            ? `${course.kode_mk} class ${course.kelas}`
            : course.kode_mk,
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
  ipk: 3.65,
  earnedSks: 108,
};

export function createSampleEvents(today: string): AgendaEvent[] {
  const monday = mondayOf(today);
  const classes = [
    {
      offset: 0,
      course: "Rekayasa Perangkat Lunak",
      time: "07:30",
      endTime: "10:00",
      location: "IF-101",
    },
    {
      offset: 0,
      course: "Probabilitas dan Statistika",
      time: "13:00",
      endTime: "14:40",
      location: "IF-105",
    },
    {
      offset: 1,
      course: "Jaringan Komputer",
      time: "10:00",
      endTime: "12:30",
      location: "IF-102",
    },
    {
      offset: 1,
      course: "Praktikum Jaringan Komputer",
      time: "15:00",
      endTime: "17:30",
      location: "Lab NCC",
    },
    {
      offset: 2,
      course: "Interaksi Manusia dan Komputer",
      time: "09:00",
      endTime: "11:30",
      location: "IF-203",
    },
    {
      offset: 2,
      course: "Kewarganegaraan",
      time: "10:30",
      endTime: "12:10",
      location: "Tower 2 Room 4",
    },
    {
      offset: 2,
      course: "Basis Data Lanjut",
      time: "13:30",
      endTime: "16:00",
      location: "IF-105",
    },
    {
      offset: 3,
      course: "Manajemen Proyek Perangkat Lunak",
      time: "08:00",
      endTime: "10:30",
      location: "IF-201",
    },
    {
      offset: 3,
      course: "Kecerdasan Buatan",
      time: "13:00",
      endTime: "15:30",
      location: "IF-103",
    },
    {
      offset: 4,
      course: "Keamanan Informasi",
      time: "08:00",
      endTime: "10:30",
      location: "IF-102",
    },
    {
      offset: 5,
      course: "Praktikum Basis Data",
      time: "08:00",
      endTime: "11:00",
      location: "Lab RPL",
    },
    {
      offset: 4,
      course: "Bahasa Inggris",
      time: "13:00",
      endTime: "14:40",
      location: "Research Center 201",
    },
  ];
  const deadlines: {
    offset: number;
    time: string;
    title: string;
    course: string;
    activity: ActivityKind;
    submission: Submission;
    description: string;
  }[] = [
    {
      offset: -1,
      time: "23:59",
      title: "Network analysis report",
      course: "Jaringan Komputer",
      activity: "assign",
      submission: "submitted",
      description:
        "Review the packet capture and prepare a short analysis of the network traffic.",
    },
    {
      offset: 0,
      time: "12:00",
      title: "Usability study proposal",
      course: "Interaksi Manusia dan Komputer",
      activity: "assign",
      submission: "not_submitted",
      description:
        "Outline your research question, participant criteria, and usability testing plan.",
    },
    {
      offset: 0,
      time: "23:59",
      title: "Quiz 4: hypothesis testing",
      course: "Probabilitas dan Statistika",
      activity: "quiz",
      submission: "not_applicable",
      description: "Online quiz on Classroom. One attempt, 30 minutes.",
    },
    {
      offset: 2,
      time: "17:00",
      title: "Sprint review and documentation",
      course: "Rekayasa Perangkat Lunak",
      activity: "assign",
      submission: "draft",
      description:
        "Prepare the sprint review, update the project documentation, and summarize your team's progress.",
    },
    {
      offset: 5,
      time: "23:59",
      title: "Project risk assessment",
      course: "Manajemen Proyek Perangkat Lunak",
      activity: "assign",
      submission: "not_submitted",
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
    })),
  ].sort((a, b) => eventTimestamp(a) - eventTimestamp(b));
}

/* Attendance (MIA Presensi). */
export type AttendanceCourse = {
  id_kelas: string | number;
  nama_mk: string;
  nama_kelas: string | null;
  is_wajib_presensi: boolean | null;
};
export type AttendanceStats = {
  hadir: number | null;
  izin: number | null;
  sakit: number | null;
  alpa: number | null;
};
export type Attendance = {
  courses: AttendanceCourse[];
  stats: AttendanceStats | null;
  /** Every class's totals, when requested with `allStats`. */
  all?: { id_kelas: string; stats: ServiceResult<AttendanceStats> }[];
};

const sampleCourseNames = [
  ["Rekayasa Perangkat Lunak", "A"],
  ["Probabilitas dan Statistika", "B"],
  ["Jaringan Komputer", "A"],
  ["Interaksi Manusia dan Komputer", "B"],
  ["Basis Data Lanjut", "C"],
  ["Manajemen Proyek Perangkat Lunak", "A"],
  ["Kecerdasan Buatan", "B"],
  ["Keamanan Informasi", "A"],
  ["Kewarganegaraan", "D"],
  ["Bahasa Inggris", "F"],
] as const;

export const sampleAttendance: AttendanceCourse[] = sampleCourseNames.map(
  ([name, kelas], index) => ({
    id_kelas: `sample-${index + 1}`,
    nama_mk: name,
    nama_kelas: kelas,
    is_wajib_presensi: name !== "Bahasa Inggris",
  }),
);

/** Plausible totals for the sample workspace, varied per course. */
export function sampleAttendanceStats(id: string): AttendanceStats {
  const index = Number(id.replace(/\D/g, "")) || 1;
  const izin = index % 3 === 0 ? 1 : 0;
  const sakit = index % 4 === 0 ? 1 : 0;
  const alpa = index % 5 === 0 ? 1 : 0;
  return { hadir: 11 - izin - sakit - alpa, izin, sakit, alpa };
}

/* SKEM (Kemahasiswaan). */
export const skemStatuses = {
  not_started: "Not started",
  unavailable: "Unavailable",
  in_review: "In review",
  approved: "Approved",
  returned: "Needs revision",
  incomplete: "Requirements not met",
  unknown: "Check in StudentConnect",
} as const;

export type SkemSemester = {
  semester: number;
  status: keyof typeof skemStatuses;
  credits?: number | null;
  ip?: number | null;
};

export type SkemProgress = {
  credits: number | null;
  target?: number | null;
  ipk: number | null;
  complete: boolean | null;
  currentSemester?: number | null;
  semesters?: SkemSemester[];
  applicationUrl?: string | null;
};

export const skemSample: SkemProgress = {
  credits: 112.5,
  target: 150,
  ipk: 3.2,
  complete: false,
  currentSemester: 5,
  semesters: [
    { semester: 1, status: "unavailable" },
    { semester: 2, status: "approved", credits: 35, ip: 3.15 },
    { semester: 3, status: "approved", credits: 42, ip: 3.28 },
    { semester: 4, status: "in_review" },
    { semester: 5, status: "not_started" },
    { semester: 6, status: "not_started" },
  ],
};

/** IPS per semester for the sample workspace. */
export const ipsSample = [3.4, 3.55, 3.36, 3.82, 3.71, 3.91];

/* Classroom grades and announcements (sample). */
export const sampleClassroomGrades: ClassroomGrades = {
  courses: [
    { courseId: 1, course: "Rekayasa Perangkat Lunak (A)", grade: "86.40" },
    { courseId: 2, course: "Jaringan Komputer (A)", grade: "78.25" },
    { courseId: 3, course: "Probabilitas dan Statistika (B)", grade: null },
    {
      courseId: 4,
      course: "Interaksi Manusia dan Komputer (B)",
      grade: "91.00",
    },
  ],
};

export function sampleCourseGradeItems(courseId: number): CourseGradeItems {
  const base = 70 + ((courseId * 7) % 20);
  const item = (
    name: string,
    grade: number | null,
    weight: string | null,
    feedback: string | null = null,
  ): GradeItem => ({
    name,
    group: false,
    grade: grade == null ? null : `${grade}.00`,
    range: "0–100",
    percentage: grade == null ? null : `${grade}.00 %`,
    weight,
    feedback,
  });
  return {
    items: [
      {
        name: "Assignments",
        group: true,
        grade: null,
        range: null,
        percentage: null,
        weight: null,
        feedback: null,
      },
      item("Assignment 1", base, "20.00 %"),
      item("Assignment 2", base + 6, "20.00 %", "Clear write-up."),
      item("Midterm exam", null, "30.00 %"),
      { ...item("Course total", base + 3, null), group: true },
    ],
  };
}

export function sampleAnnouncements(today: string): ClassroomAnnouncements {
  return {
    coursesChecked: 4,
    posts: [
      {
        id: 1,
        title: "Quiz 4 moved to Thursday",
        course: "Probabilitas dan Statistika",
        url: "",
        postedAt: `${addDays(today, -1)}T09:00:00+07:00`,
      },
      {
        id: 2,
        title: "Lab session replaced with an online meeting",
        course: "Jaringan Komputer",
        url: "",
        postedAt: `${addDays(today, -3)}T14:30:00+07:00`,
      },
      {
        id: 3,
        title: "Sprint review groups are out",
        course: "Rekayasa Perangkat Lunak",
        url: "",
        postedAt: null,
      },
    ],
  };
}
