import { getContext, setContext, untrack } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import { goto } from "$app/navigation";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { toast } from "svelte-sonner";
import { AuthSession } from "$lib/auth.svelte";
import { registerCourses } from "$lib/components/course/courses.svelte";
import { DashboardSource } from "./source.svelte";
import { courseOf, endTimestamp } from "./format";
import {
  attendanceMinimum,
  attendanceRisk,
  type AttendanceRisk,
} from "./presensi/presensi";
import {
  addDays,
  assignmentEvents,
  classEvents,
  createSampleEvents,
  eventTimestamp,
  jakartaToday,
  sampleAttendance,
  sampleAttendanceStats,
  sampleMeetings,
  type AgendaEvent,
  type Attendance,
  type AttendanceCourse,
  type AttendanceStats,
  type ClassroomAnnouncements,
  type ClassroomFinished,
  type ClassroomSubmissions,
  type ClassroomTimeline,
  type Meeting,
  type MiaDashboard,
  type Transcript,
  type SkemProgress,
} from "./data";

/** The five places in the workspace, in navigation order. */
export const sections = [
  {
    id: "today",
    href: "/dashboard",
    label: "Today",
    icon: "sun-horizon",
    key: "T",
    description: "What's next and what's due",
  },
  {
    id: "schedule",
    href: "/schedule",
    label: "Schedule",
    icon: "calendar-dots",
    key: "S",
    description: "Classes and deadlines by week",
  },
  {
    id: "assignments",
    href: "/assignments",
    label: "Assignments",
    icon: "clipboard-text",
    key: "A",
    description: "Classroom deadlines",
  },
  {
    id: "presensi",
    href: "/presensi",
    label: "Presensi",
    icon: "user-check",
    key: "P",
    description: "Attendance by course",
  },
  {
    id: "record",
    href: "/record",
    label: "Record",
    icon: "graduation-cap",
    key: "R",
    description: "IPK, SKS and SKEM",
  },
] as const;

export type SectionId = (typeof sections)[number]["id"];
export type ScheduleView = "timeline" | "week" | "day" | "month" | "agenda";
type AttendanceDetail = {
  loading: boolean;
  error: string;
  stats: AttendanceStats | null;
};

export class Workspace {
  auth = new AuthSession();
  classroom = new DashboardSource<ClassroomTimeline>(
    "classroom_get_timeline",
    "Classroom",
  );
  academic = new DashboardSource<MiaDashboard>("mia_get_dashboard", "MIA");
  skem = new DashboardSource<SkemProgress>("skem_get_progress", "SKEM");
  attendance = new DashboardSource<Attendance>(
    "mia_get_attendance",
    "Presensi",
  );
  attendanceDetails = new SvelteMap<string, AttendanceDetail>();
  transcript = new DashboardSource<Transcript>(
    "mia_get_transcript",
    "MIA transcript",
  );
  classroomSubmissions = new DashboardSource<ClassroomSubmissions>(
    "classroom_get_submissions",
    "Classroom submissions",
  );
  classroomFinished = new DashboardSource<ClassroomFinished>(
    "classroom_get_finished",
    "Classroom",
  );
  /** Today is showing announcements, so load them in the Classroom chain. */
  #wantAnnouncements = false;
  announcements = new DashboardSource<ClassroomAnnouncements>(
    "classroom_get_announcements",
    "Classroom announcements",
  );

  mounted = $state(false);
  now = $state(Date.now());

  /* Overlays and chrome. */
  selected = $state<AgendaEvent | null>(null);
  sheetOpen = $state(false);
  commandOpen = $state(false);
  shortcutsOpen = $state(false);
  logoutOpen = $state(false);
  sidebarCollapsed = $state(false);
  /** Tablet widths always show the icon rail. */
  railOnly = $state(false);
  /** True between "G" and the key that completes a go-to shortcut. */
  keyLeader = $state(false);

  /* Schedule context survives moving between pages. */
  schedule = $state<{
    view: ScheduleView;
    date?: string;
    classes: boolean;
    deadlines: boolean;
  }>({ view: "timeline", classes: true, deadlines: true });

  demo = $derived(this.mounted && !this.auth.native);
  ready = $derived(
    this.demo ||
      this.auth.status.state === "signed_in" ||
      this.auth.status.state === "signing_out",
  );
  today = $derived(jakartaToday(new Date(this.now)));

  classroomState = $derived(this.#appState("classroom"));
  miaState = $derived(this.#appState("mia"));
  skemState = $derived(this.#appState("kemahasiswaan"));
  connecting = $derived(
    this.auth.status.apps.some((app) => app.state === "checking"),
  );
  failedApps = $derived(
    this.auth.status.apps.filter((app) => app.state === "failed"),
  );

  timeline = $derived(this.classroom.data);
  mia = $derived(this.academic.data);
  courses = $derived(
    this.mia && "Ok" in this.mia.schedule ? this.mia.schedule.Ok : null,
  );
  progress = $derived(
    this.mia && "Ok" in this.mia.progress ? this.mia.progress.Ok : null,
  );
  history = $derived(
    this.mia?.history && "Ok" in this.mia.history
      ? this.mia.history.Ok
      : undefined,
  );
  scheduleError = $derived(
    this.mia && "Err" in this.mia.schedule ? this.mia.schedule.Err : "",
  );
  progressError = $derived(
    this.mia && "Err" in this.mia.progress ? this.mia.progress.Err : "",
  );
  teachingWeek = $derived(this.demo ? 12 : this.mia?.teaching_week);

  events = $derived.by(() =>
    this.demo
      ? createSampleEvents(this.today)
      : [
          ...(this.timeline
            ? assignmentEvents(
                this.timeline,
                this.classroomSubmissions.data,
                this.classroomFinished.data,
              )
            : []),
          ...(this.courses ? classEvents(this.courses, this.today) : []),
        ].sort((a, b) => eventTimestamp(a) - eventTimestamp(b)),
  );
  classes = $derived(this.events.filter((event) => event.kind === "class"));
  deadlines = $derived(
    this.events.filter((event) => event.kind === "deadline"),
  );
  currentClass = $derived(
    this.classes.find(
      (event) =>
        eventTimestamp(event) <= this.now && endTimestamp(event) > this.now,
    ),
  );
  nextClass = $derived(
    this.classes.find((event) => eventTimestamp(event) > this.now),
  );
  upcomingDeadlines = $derived(
    this.deadlines.filter((event) => eventTimestamp(event) >= this.now),
  );
  pastDeadlines = $derived(
    this.deadlines
      .filter((event) => eventTimestamp(event) < this.now)
      .reverse(),
  );

  classesReady = $derived(this.demo || !!this.courses);
  deadlinesReady = $derived(this.demo || !!this.timeline);
  classesLoading = $derived(
    !this.demo &&
      !this.courses &&
      (!this.miaState || this.miaState === "checking" || this.academic.loading),
  );
  deadlinesLoading = $derived(
    !this.demo &&
      !this.timeline &&
      (!this.classroomState ||
        this.classroomState === "checking" ||
        this.classroom.loading),
  );
  /** Classroom's loaded window: the past 14 days and the next 6 weeks. */
  firstDate = $derived(
    this.timeline
      ? jakartaToday(new Date(this.timeline.from * 1000))
      : this.demo
        ? undefined
        : addDays(this.today, -14),
  );
  lastDate = $derived(
    this.timeline
      ? jakartaToday(new Date(this.timeline.through * 1000))
      : this.demo
        ? undefined
        : addDays(this.today, 42),
  );

  refreshing = $derived(
    this.classroom.loading ||
      this.academic.loading ||
      this.skem.loading ||
      this.attendance.loading,
  );
  canRefresh = $derived(
    !this.demo &&
      !this.refreshing &&
      !this.auth.busy &&
      [this.classroomState, this.miaState, this.skemState].includes(
        "connected",
      ),
  );
  updatedAt = $derived(
    Math.max(
      0,
      ...[this.classroom, this.academic, this.skem, this.attendance].map(
        (source) => source.updatedAt ?? 0,
      ),
    ) || null,
  );

  #appState(name: string) {
    return this.auth.status.apps.find((app) => app.app === name)?.state;
  }

  /** Wire loading, redirects and the clock. Call during component init. */
  start() {
    // Untracked: this setup must run once per workspace, never re-run.
    $effect(() =>
      untrack(() => {
        const stop = this.auth.mount();
        this.mounted = true;
        // Phones open the schedule as a list; wider screens as the timeline.
        if (matchMedia("(max-width: 47.99rem)").matches)
          this.schedule.view = "agenda";
        try {
          this.sidebarCollapsed =
            localStorage.getItem("mia-sidebar") === "collapsed";
        } catch {
          // Keep the default layout.
        }
        const timer = setInterval(() => (this.now = Date.now()), 30_000);
        return () => {
          this.#clearSources();
          stop();
          clearInterval(timer);
        };
      }),
    );

    $effect(() => {
      if (
        this.auth.native &&
        (this.auth.status.state === "signed_out" ||
          this.auth.status.state === "error")
      )
        void goto("/login", { replaceState: true });
    });

    $effect(() => {
      if (this.signedIn && this.classroomState === "connected")
        untrack(() => void this.loadClassroom());
    });
    $effect(() => {
      if (this.signedIn && this.miaState === "connected")
        untrack(() => void this.academic.load());
    });
    // Once MIA has answered, fetch what the other pages need (memory only).
    $effect(() => {
      if (this.signedIn && this.mia) {
        this.ensureAttendance();
        this.ensureTranscript();
      }
    });
    $effect(() => {
      if (this.signedIn && (this.mia || this.academic.error)) this.ensureSkem();
    });
    $effect(() => {
      if (!this.signedIn) {
        untrack(() => {
          this.#clearSources();
          this.sheetOpen = false;
          this.selected = null;
          if (this.auth.native) this.commandOpen = false;
        });
      }
    });

    $effect.pre(() => {
      registerCourses([
        ...this.events.map(courseOf),
        ...(this.demo
          ? sampleAttendance
          : (this.attendance.data?.courses ?? [])
        ).map((course) => course.nama_mk),
      ]);
    });
  }

  get signedIn() {
    return this.auth.status.state === "signed_in";
  }

  #clearSources() {
    this.classroom.clear();
    this.academic.clear();
    this.skem.clear();
    this.attendance.clear();
    this.attendanceDetails.clear();
    this.announcements.clear();
    this.classroomSubmissions.clear();
    this.classroomFinished.clear();
    this.#wantAnnouncements = false;
    this.transcript.clear();
  }

  persistSidebar() {
    try {
      localStorage.setItem(
        "mia-sidebar",
        this.sidebarCollapsed ? "collapsed" : "expanded",
      );
    } catch {
      // Not persisted; the choice still applies now.
    }
  }

  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    this.persistSidebar();
  }

  /** Load SKEM the first time the Record page asks for it. */
  ensureSkem() {
    // Untracked so the caller's effect never retries a failed load in a loop.
    if (this.signedIn && this.skemState === "connected" && !this.skem.data)
      untrack(() => void this.skem.load());
  }

  /** Load the MIA transcript the first time the Record page asks. */
  ensureTranscript() {
    if (this.signedIn && this.miaState === "connected" && !this.transcript.data)
      untrack(() => void this.transcript.load());
  }

  /** Every planned meeting of a class, from the bulk Presensi load. */
  meetings(id: string): Meeting[] | null {
    if (this.demo) return sampleMeetings(id, this.today);
    const item = this.attendance.data?.all?.find(
      (entry) => String(entry.id_kelas) === id,
    );
    return item?.meetings && "Ok" in item.meetings ? item.meetings.Ok : null;
  }

  /** Meetings planned for a class this semester, when MIA reports it. */
  plannedMeetings(id: string): number | undefined {
    if (this.demo) return 16;
    const item = this.attendance.data?.all?.find(
      (entry) => String(entry.id_kelas) === id,
    );
    return item?.planned ?? undefined;
  }

  /**
   * Classroom in order of what matters, because Moodle serves one request
   * per session at a time: deadlines (instant), then submission status and
   * undated work, then announcements if Today wants them, then finished
   * work from the calendars (slow on a fresh session).
   */
  async loadClassroom(force = false) {
    await this.classroom.load();
    const timeline = this.classroom.data;
    if (!timeline || !this.signedIn) return;
    const known = timeline.deadlines
      .filter((item) => item.kind === "assign")
      .map(({ id, url }) => ({ id, url }));
    await this.classroomSubmissions.load({ known, force });
    if (this.#wantAnnouncements || this.announcements.data)
      await this.announcements.load({ force: false });
    await this.classroomFinished.load({
      known: timeline.deadlines.map((item) => item.id),
    });
  }

  /** Submission status is still being read from Classroom. */
  checkingSubmissions = $derived(
    !this.demo &&
      !!this.timeline &&
      !this.classroomSubmissions.data &&
      !this.classroomSubmissions.error,
  );

  /** Load course announcements the first time Today shows them. */
  ensureAnnouncements() {
    this.#wantAnnouncements = true;
    // Inside the Classroom chain they load after submission status; only
    // start them here once that chain has moved on.
    if (!this.classroomSubmissions.data && !this.classroomSubmissions.error)
      return;
    if (
      this.signedIn &&
      this.classroomState === "connected" &&
      !this.announcements.data
    )
      untrack(() => void this.announcements.load());
  }

  /** Load the Presensi course list, with every class's totals, the first
   *  time it is needed. */
  ensureAttendance() {
    if (this.signedIn && this.miaState === "connected" && !this.attendance.data)
      untrack(() => void this.attendance.load({ allStats: true }));
  }

  /** Totals from the bulk load, keyed by class id. */
  bulkAttendance = $derived(
    new Map(
      (this.attendance.data?.all ?? []).flatMap((item) =>
        "Ok" in item.stats ? [[String(item.id_kelas), item.stats.Ok]] : [],
      ),
    ),
  );

  attendanceDetail(id: string): AttendanceDetail | undefined {
    if (this.demo)
      return { loading: false, error: "", stats: sampleAttendanceStats(id) };
    const own = this.attendanceDetails.get(id);
    if (own?.stats || own?.loading || own?.error) return own;
    const bulk = this.bulkAttendance.get(id);
    return bulk ? { loading: false, error: "", stats: bulk } : own;
  }

  /** Each required course's distance from the attendance minimum. */
  attendanceRisks = $derived.by(() => {
    const courses = this.demo
      ? sampleAttendance
      : (this.attendance.data?.courses ?? []);
    const out: { course: AttendanceCourse; risk: AttendanceRisk }[] = [];
    for (const course of courses) {
      if (course.is_wajib_presensi === false) continue;
      const id = String(course.id_kelas);
      const stats = this.attendanceDetail(id)?.stats;
      if (!stats) continue;
      // The lecturers' plan, or at least the meetings already opened.
      const opened = this.meetings(id)?.length ?? 0;
      const plan = this.plannedMeetings(id);
      const planned = plan ? Math.max(plan, opened) : undefined;
      out.push({
        course,
        risk: attendanceRisk(stats, attendanceMinimum, { planned }),
      });
    }
    return out;
  });

  async loadAttendanceDetail(id: string, force = false) {
    if (this.demo || !this.signedIn || this.miaState !== "connected") return;
    const existing = untrack(() => this.attendanceDetails.get(id));
    // A finished or failed load waits for an explicit retry or refresh.
    if (existing?.loading || ((existing?.stats || existing?.error) && !force))
      return;
    this.attendanceDetails.set(id, {
      loading: true,
      error: "",
      stats: existing?.stats ?? null,
    });
    try {
      const data = await invoke<Attendance>("mia_get_attendance", {
        classId: id,
      });
      this.attendanceDetails.set(id, {
        loading: false,
        error: "",
        stats: data.stats,
      });
    } catch (error) {
      this.attendanceDetails.set(id, {
        loading: false,
        error:
          typeof error === "string"
            ? error
            : "Could not load attendance totals. Please try again.",
        stats: existing?.stats ?? null,
      });
    }
  }

  refresh() {
    if (!this.canRefresh) return;
    this.now = Date.now();
    if (this.classroomState === "connected") {
      void this.loadClassroom(true);
    }
    if (this.miaState === "connected") {
      void this.academic.load();
      if (this.transcript.data || this.transcript.error)
        void this.transcript.load();
      if (this.attendance.data || this.attendance.error)
        void this.attendance.load({ allStats: true });
      for (const id of this.attendanceDetails.keys())
        void this.loadAttendanceDetail(id, true);
    }
    if (this.skemState === "connected" && (this.skem.data || this.skem.error))
      void this.skem.load();
  }

  reconnect() {
    void this.auth.action("auth_connect_apps");
  }

  openEvent(event: AgendaEvent) {
    this.selected = event;
    this.sheetOpen = true;
  }

  /**
   * Opens an ITS page. The desktop app hands it to the default browser; the
   * browser preview follows the link normally.
   */
  openExternal(event: MouseEvent | null, url: string) {
    if (!this.auth.native) {
      if (!event) window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    event?.preventDefault();
    openUrl(url).catch(() =>
      toast.error("Could not open the link in your browser.", {
        description: "Check that a default browser is set, then try again.",
      }),
    );
  }
}

const key = Symbol("workspace");

export function setWorkspace(workspace: Workspace) {
  setContext(key, workspace);
  return workspace;
}

export function getWorkspace(): Workspace {
  return getContext<Workspace>(key);
}
