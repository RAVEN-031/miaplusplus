<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { openUrl } from "@tauri-apps/plugin-opener";
  import { onMount, untrack } from "svelte";
  import {
    ArrowUpRight,
    CalendarDays,
    ClipboardList,
    ExternalLink,
    LogOut,
    RefreshCw,
  } from "@lucide/svelte";
  import { AuthSession } from "$lib/auth.svelte";
  import AttendancePanel from "$lib/dashboard/AttendancePanel.svelte";
  import Agenda from "$lib/dashboard/Agenda.svelte";
  import CourseTimeline from "$lib/dashboard/CourseTimeline.svelte";
  import WeekGrid from "$lib/dashboard/WeekGrid.svelte";
  import SkemPage from "$lib/dashboard/SkemPage.svelte";
  import { dashboardView } from "$lib/dashboard/views";
  import DueList from "$lib/dashboard/DueList.svelte";
  import Account from "$lib/dashboard/Account.svelte";
  import Rail from "$lib/dashboard/Rail.svelte";
  import RecordPanel from "$lib/dashboard/RecordPanel.svelte";
  import { DashboardSource } from "$lib/dashboard/source.svelte";
  import { Button, Dialog } from "$lib/ui";
  import {
    academicSample,
    addDays,
    assignmentEvents,
    classEvents,
    createSampleEvents,
    eventTimestamp,
    formatDay,
    formatJakartaTime,
    itsApps,
    jakartaToday,
    mondayOf,
    type AgendaEvent,
    type ClassroomTimeline,
    type MiaDashboard,
  } from "$lib/dashboard/data";

  const auth = new AuthSession();
  const classroom = new DashboardSource<ClassroomTimeline>(
    "classroom_get_timeline",
    "Classroom",
  );
  const academic = new DashboardSource<MiaDashboard>(
    "mia_get_dashboard",
    "MIA",
  );
  const skem = new DashboardSource<{
    credits: number | null;
    ipk: number | null;
    complete: boolean | null;
  }>("skem_get_progress", "SKEM");
  let mounted = $state(false);
  let now = $state(Date.now());
  let routeError = $state("");
  let linkError = $state("");
  let selected = $state<AgendaEvent | null>(null);
  let detailsOpen = $state(false);
  let calendarView = $state<"timeline" | "day">("timeline");
  let selectedDay = $state(jakartaToday());
  let agendaView = $state("today");
  let attendancePanel: ReturnType<typeof AttendancePanel> | undefined =
    $state();
  const view = $derived(dashboardView(page.url.hash));
  const headings = {
    dashboard: "Dashboard",
    presensi: "Presensi",
    assignments: "Assignments",
    skem: "SKEM",
  };
  let compactRail = $state(false);
  let railPreference = $state<boolean | null>(null);
  const railCollapsed = $derived(railPreference ?? compactRail);
  function toggleRail() {
    railPreference = !railCollapsed;
    try {
      localStorage.setItem("mia-rail-collapsed", String(railPreference));
    } catch {}
  }

  const timeline = $derived(classroom.data);
  const mia = $derived(academic.data);
  const today = $derived(jakartaToday(new Date(now)));
  const demo = $derived(mounted && !auth.native);
  const weekStart = $derived(mondayOf(today));
  const weekDays = $derived(
    Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
  );
  const teachingWeek = $derived(demo ? 12 : mia?.teaching_week);
  const teachingWeekLabel = $derived(
    teachingWeek == null
      ? ""
      : teachingWeek > 0
        ? `Minggu Perkuliahan ke-${teachingWeek}`
        : "Di luar masa perkuliahan",
  );
  const ready = $derived(
    demo ||
      auth.status.state === "signed_in" ||
      auth.status.state === "signing_out",
  );
  const appState = (name: string) =>
    auth.status.apps.find((app) => app.app === name)?.state;
  const classroomState = $derived(appState("classroom"));
  const miaState = $derived(appState("mia"));
  const skemState = $derived(appState("kemahasiswaan"));
  const refreshing = $derived(
    classroom.loading || academic.loading || skem.loading,
  );
  const connecting = $derived(
    auth.status.apps.some((app) => app.state === "checking"),
  );
  const courses = $derived(
    mia && "Ok" in mia.schedule ? mia.schedule.Ok : null,
  );
  const progress = $derived(
    mia && "Ok" in mia.progress ? mia.progress.Ok : null,
  );
  const studyHistory = $derived(
    mia?.history && "Ok" in mia.history ? mia.history.Ok : undefined,
  );
  const events = $derived(
    demo
      ? createSampleEvents(today)
      : [
          ...(timeline ? assignmentEvents(timeline) : []),
          ...(courses ? classEvents(courses, today) : []),
        ].sort((a, b) => eventTimestamp(a) - eventTimestamp(b)),
  );
  const classes = $derived(events.filter((event) => event.kind === "class"));
  const assignments = $derived(
    events.filter((event) => event.kind === "deadline"),
  );
  const todayItems = $derived(events.filter((event) => event.date === today));
  const classCount = $derived(
    todayItems.filter((event) => event.kind === "class").length,
  );
  const dueCount = $derived(todayItems.length - classCount);
  const nextAssignment = $derived(
    assignments.find((event) => eventTimestamp(event) >= now),
  );
  const upcoming = $derived.by(() => {
    const end = addDays(today, 7);
    return assignments.filter(
      (event) => eventTimestamp(event) >= now && event.date < end,
    );
  });
  const overdue = $derived(
    assignments.filter((event) => eventTimestamp(event) < now).reverse(),
  );
  const name = $derived(auth.status.name?.trim().split(/\s+/)[0]);
  const nextClass = $derived(
    classes.find((event) => eventTimestamp(event) >= now),
  );
  const classroomStatus = $derived(
    classroomState === "checking" || !classroomState
      ? "Connecting to Classroom…"
      : classroomState === "failed"
        ? "Classroom needs to reconnect."
        : classroom.loading
          ? "Loading deadlines from Classroom…"
          : "",
  );
  const scheduleError = $derived(
    mia && "Err" in mia.schedule ? mia.schedule.Err : "",
  );
  const progressError = $derived(
    mia && "Err" in mia.progress ? mia.progress.Err : "",
  );
  const firstDate = $derived(
    timeline
      ? jakartaToday(new Date(timeline.from * 1000))
      : demo
        ? undefined
        : addDays(today, -14),
  );
  const lastDate = $derived(
    timeline
      ? jakartaToday(new Date(timeline.through * 1000))
      : demo
        ? undefined
        : addDays(today, 42),
  );
  const canRefresh = $derived(
    (view === "skem"
      ? skemState === "connected"
      : (view !== "presensi" && classroomState === "connected") ||
        (view !== "assignments" && miaState === "connected")) &&
      !refreshing &&
      !auth.busy,
  );
  const greeting = $derived.by(() => {
    const hour = Number(formatJakartaTime(new Date(now)).slice(0, 2));
    const part = hour < 11 ? "morning" : hour < 15 ? "afternoon" : "evening";
    return name ? `Good ${part}, ${name}` : `Good ${part}`;
  });

  onMount(() => {
    const stop = auth.mount();
    mounted = true;
    const narrow = matchMedia("(max-width: 79.99rem)");
    const syncRail = () => (compactRail = narrow.matches);
    syncRail();
    narrow.addEventListener("change", syncRail);
    try {
      const preference = localStorage.getItem("mia-rail-collapsed");
      if (preference === "true" || preference === "false")
        railPreference = preference === "true";
    } catch {}

    const timer = setInterval(updateClock, 30_000);
    return () => {
      clearSources();
      stop();
      clearInterval(timer);
      narrow.removeEventListener("change", syncRail);
    };
  });

  async function backToLogin() {
    try {
      await goto("/login", { replaceState: true });
    } catch {
      routeError = "Could not open the sign-in screen.";
    }
  }

  $effect(() => {
    if (
      auth.native &&
      (auth.status.state === "signed_out" || auth.status.state === "error")
    ) {
      void backToLogin();
    }
  });

  $effect(() => {
    if (auth.status.state === "signed_in" && classroomState === "connected") {
      untrack(() => void classroom.load());
    }
  });

  $effect(() => {
    if (auth.status.state === "signed_in" && miaState === "connected") {
      untrack(() => void academic.load());
    }
  });

  $effect(() => {
    if (
      auth.status.state === "signed_in" &&
      skemState === "connected" &&
      view === "skem"
    ) {
      untrack(() => {
        if (!skem.data) void skem.load();
      });
    }
  });

  $effect(() => {
    if (auth.status.state !== "signed_in") {
      clearSources();
      detailsOpen = false;
      selected = null;
    }
  });

  $effect(() => {
    if (mounted && view) window.scrollTo(0, 0);
  });

  function clearSources() {
    classroom.clear();
    academic.clear();
    skem.clear();
  }

  function refresh() {
    if (!canRefresh) return;
    updateClock();
    if (view === "skem") {
      void skem.load();
      return;
    }
    if (view !== "presensi" && classroomState === "connected")
      void classroom.load();
    if (view !== "assignments" && miaState === "connected")
      void academic.load();
    if (view === "presensi") attendancePanel?.refresh();
  }

  function updateClock() {
    const followedToday = selectedDay === today;
    now = Date.now();
    if (followedToday) selectedDay = today;
  }

  function showDetails(event: AgendaEvent) {
    selected = event;
    linkError = "";
    detailsOpen = true;
  }

  function openClassDay(date: string) {
    selectedDay = date;
    agendaView = "today";
    calendarView = "day";
    void goto("#presensi");
  }

  function relativeDay(date: string) {
    if (date === today) return "today";
    if (date === addDays(today, 1)) return "tomorrow";
    return `on ${formatDay(date, { weekday: "long", day: "numeric", month: "long" })}`;
  }

  async function openApp(event: MouseEvent, url: string) {
    if (!auth.native) return;
    event.preventDefault();
    linkError = "";
    try {
      await openUrl(url);
    } catch {
      linkError = "Could not open the link in your browser. Try again.";
    }
  }
</script>

<svelte:head>
  <title>{headings[view]} · MIA++</title>
  <meta
    name="description"
    content="Your classes, deadlines and academic record in MIA++."
  />
</svelte:head>

<a class="skip-link" href="#dashboard">Skip to dashboard</a>
<div class="planner" class:rail-collapsed={railCollapsed}>
  <Rail {auth} {demo} {ready} collapsed={railCollapsed} ontoggle={toggleRail} />
  <main id="dashboard" class:home-view={view === "dashboard"}>
    {#if ready}
      <header class="topbar" class:home={view === "dashboard"}>
        <div class="hello">
          <h1>
            {view === "dashboard"
              ? demo
                ? "Sample dashboard"
                : greeting
              : headings[view]}
          </h1>
          {#if view === "dashboard"}
            <div class="dashboard-context">
              <time datetime={today}>{formatDay(today, { weekday: "long", day: "numeric", month: "long" })}</time>
              {#if teachingWeekLabel}<span class="teaching-week">{teachingWeekLabel}</span>{/if}
            </div>
          {:else}
            <p>{demo ? "Sample data" : view === "presensi" ? "Class schedule and attendance" : view === "assignments" ? "Deadlines synced from Classroom" : "Extracurricular credit and applications"}</p>
          {/if}
        </div>
        <div class="header-actions">
          {#if !demo}
            <Button
              variant="secondary"
              size="sm"
              disabled={!canRefresh}
              onclick={refresh}
            >
              <RefreshCw
                size={14}
                class={refreshing ? "spin" : ""}
                aria-hidden="true"
              />
              {refreshing ? "Refreshing…" : "Refresh"}
            </Button>
          {/if}
          <div class="phone-session">
            {#if demo}
              <a class="leave" href="/login" aria-label="Leave sample"
                ><LogOut size={16} aria-hidden="true" /></a
              >
            {:else}
              <Account {auth} placement="header" />
            {/if}
          </div>
        </div>
      </header>

      {#if view === "dashboard"}
        <div class="dashboard-grid">
          <section class="panel home-week" aria-labelledby="home-week-heading">
            <div class="week-title">
              <h2 id="home-week-heading">Weekly timetable</h2>
              <span
                >{formatDay(weekStart, { day: "numeric", month: "short" })} – {formatDay(
                  addDays(weekStart, 6),
                  { day: "numeric", month: "short" },
                )}</span
              >
            </div>
            <div class="calendar-context">
              <span class="today-label">Today</span>
              {@render counts()}
            </div>
            <div class="home-week-grid">
              <WeekGrid
                {events}
                start={weekStart}
                {now}
                onselect={showDetails}
                onday={openClassDay}
                compact
              />
            </div>
            <div
              class="week-strip"
              role="group"
              aria-label="This week’s class dates"
            >
              {#each weekDays as day (day)}
                <button
                  type="button"
                  aria-current={day === today ? "date" : undefined}
                  aria-label={formatDay(day, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                  onclick={() => openClassDay(day)}
                >
                  <span>{formatDay(day, { weekday: "short" })}</span>
                  <strong class="num"
                    >{formatDay(day, { day: "numeric" })}</strong
                  >
                </button>
              {/each}
            </div>

            <ul class="today-events" aria-label="Today’s schedule">
              {#each todayItems.slice(0, 3) as event (event.id)}
                <li>
                  <button type="button" onclick={() => showDetails(event)}>
                    <time class="num">{event.time}</time>
                    <strong>{event.title}</strong>
                    <span class:due-kind={event.kind === "deadline"}>{event.kind === "class" ? "Class" : "Due"}</span>
                  </button>
                </li>
              {:else}
                <li class="quiet">{demo || (courses && timeline) ? "No classes or deadlines today." : "Today’s schedule is unavailable."}</li>
              {/each}
            </ul>
            <div class="calendar-legend" aria-label="Calendar key">
              <span><i></i>Class</span><span><i class="due-key"></i>Deadline</span>
              <span class="calendar-zone">WIB</span>
            </div>
          </section>
          <div class="home-lower">
            <section class="panel next-panel" aria-labelledby="next-heading">
              <h2 id="next-heading">Up next</h2>
              <div class="next-rows">
          {@render summary(
            "Next class",
            "presensi",
            nextClass,
            !demo && (academic.loading || !miaState)
              ? "Loading timetable…"
              : !demo &&
                  (scheduleError || academic.error || miaState === "failed")
                ? "Timetable unavailable"
                : "No upcoming class",
          )}
          {@render summary(
            "Next assignment",
            "assignments",
            nextAssignment,
            !demo && !timeline
              ? classroomStatus || "Deadlines unavailable"
              : "No upcoming deadline",
          )}

              </div>
            </section>
            <div class="panel home-record">
              <RecordPanel {demo} sample={academicSample} {progress} history={studyHistory}
                progressNote={progressError || (!demo && academic.loading && !progress ? "Loading your record from MIA…" : "")} />
            </div>
          </div>
        </div>
      {:else if view === "presensi"}
        {@render syncNotices()}
        <div class="panel">
          <div
            class="calendar-switch"
            role="group"
            aria-label="Class calendar layout"
          >
            <button
              type="button"
              aria-pressed={calendarView === "timeline"}
              onclick={() => (calendarView = "timeline")}>Timeline</button
            >
            <button
              type="button"
              aria-pressed={calendarView === "day"}
              onclick={() => (calendarView = "day")}>Daily schedule</button
            >
          </div>
          {#if calendarView === "timeline"}
            <CourseTimeline
              events={classes}
              {today}
              {firstDate}
              {lastDate}
              title="Class calendar"
              onselect={showDetails}
            />
          {:else}
            <Agenda
              events={classes}
              {today}
              {now}
              bind:selected={selectedDay}
              bind:view={agendaView}
              {firstDate}
              {lastDate}
              unavailable={!demo && !courses}
              onselect={showDetails}
            />
          {/if}
          {#if courses?.some((course) => course.jadwal_berulang.length)}
            <p class="footnote">
              Recurring MIA class times are shown for the current week.
            </p>
          {/if}
        </div>
        <div class="panel">
          <AttendancePanel
            bind:this={attendancePanel}
            connected={miaState === "connected" &&
              auth.status.state === "signed_in"}
            {demo}
            onopen={openApp}
          />
        </div>
      {:else if view === "assignments"}
        {@render syncNotices()}
        <div class="panel">
          <CourseTimeline
            events={assignments}
            {today}
            {firstDate}
            {lastDate}
            title="Deadline calendar"
            onselect={showDetails}
          />
        </div>
        <div class="panel">
          <DueList
            {overdue}
            {upcoming}
            {today}
            loaded={demo || !!timeline}
            status={classroomStatus || "Classroom deadlines are unavailable."}
            pastLabel={demo ? "" : " in the last 14 days"}
            onselect={showDetails}
          />
        </div>
      {:else}
        {#if skemState === "failed" || skem.error}
          {@render notice(
            skem.error || "Kemahasiswaan needs to reconnect.",
            skemState === "failed",
            auth.busy || connecting || skem.loading,
            () => skem.load(),
          )}
        {/if}
        <SkemPage
          data={skem.data}
          {demo}
          note={!demo && !skem.data && skem.loading
            ? "Loading SKEM from StudentConnect…"
            : ""}
          onopen={openApp}
        />
      {/if}
      {#if linkError && !detailsOpen}<p class="error" role="alert">
          {linkError}
        </p>{/if}
    {:else}
      <div class="waiting" role="status">
        <h1>{routeError || "Opening your dashboard…"}</h1>
        {#if routeError}<a href="/login">Back to sign-in</a>{/if}
      </div>
    {/if}
  </main>
</div>

{#snippet counts()}
  <div class="today-counts">
    <a href="#presensi"
      >{demo || courses ? classCount : "—"}
      <span>{classCount === 1 ? "class" : "classes"}</span></a
    >
    <a href="#assignments"
      >{demo || timeline ? dueCount : "—"} <span>due</span></a
    >
    {#if overdue.length}<a class="past-due" href="#assignments"
        >{overdue.length} <span>past due</span></a
      >{/if}
  </div>
{/snippet}

{#snippet summary(
  label: string,
  destination: "presensi" | "assignments",
  event: AgendaEvent | undefined,
  empty: string,
)}
  <div class="next-row">
    <span class="next-icon" class:assignment={destination === "assignments"}>
      {#if destination === "presensi"}<CalendarDays size={16} aria-hidden="true" />{:else}<ClipboardList size={16} aria-hidden="true" />{/if}
    </span>
    <div class="next-content">
      <p class="next-label">{label}</p>
      {#if event}
        <button type="button" class="summary-event" onclick={() => showDetails(event)}>
          <strong>{event.title}</strong>
          <span>{relativeDay(event.date)} at <time class="num">{event.time}</time> WIB{#if event.location} · {event.location}{/if}</span>
        </button>
      {:else}
        <p class="summary-empty">{empty}</p>
      {/if}
    </div>
    <a class="next-link" href={`#${destination}`} aria-label={destination === "presensi" ? "Open Presensi" : "Open Assignments"} title={destination === "presensi" ? "Open Presensi" : "Open Assignments"}>
      <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  </div>
{/snippet}

{#snippet notice(
  message: string,
  failed: boolean,
  busy: boolean,
  retry: () => void,
)}
  <div class="notice" role="status">
    <p>{message}</p>
    <Button
      size="sm"
      variant="secondary"
      disabled={busy}
      onclick={failed ? () => auth.action("auth_connect_apps") : retry}
      >{failed ? "Reconnect" : "Try again"}</Button
    >
  </div>
{/snippet}

{#snippet syncNotices()}
  {#if !demo}
    {#if view === "assignments" && (classroomState === "failed" || classroom.error)}
      {@render notice(
        (classroom.error || classroomStatus) +
          (timeline && classroom.error
            ? " Showing the last successful refresh."
            : ""),
        classroomState === "failed",
        classroomState === "failed"
          ? auth.busy || connecting
          : classroom.loading || auth.busy,
        () => classroom.load(),
      )}
    {/if}
    {#if view === "presensi" && (miaState === "failed" || academic.error || scheduleError)}
      {@render notice(
        academic.error ||
          scheduleError ||
          "MIA needs to reconnect before your classes can load.",
        miaState === "failed",
        miaState === "failed"
          ? auth.busy || connecting
          : academic.loading || auth.busy,
        () => academic.load(),
      )}
    {/if}
  {/if}
{/snippet}

<Dialog
  bind:open={detailsOpen}
  title={selected?.title ?? "Details"}
  description={selected?.kind === "class"
    ? "Class from your MIA timetable"
    : "Assignment from Classroom"}
>
  {#if selected}
    {@const source = selected.kind === "class" ? itsApps[1] : itsApps[2]}
    {@const url = selected.url || source.url}
    <div class="details">
      <dl>
        <div>
          <dt>Course</dt>
          <dd>{selected.course}</dd>
        </div>
        <div>
          <dt>{selected.kind === "class" ? "When" : "Due"}</dt>
          <dd>
            {formatDay(selected.date, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}<br /><time class="num"
              >{selected.time}{selected.endTime
                ? `–${selected.endTime}`
                : ""}</time
            > WIB
          </dd>
        </div>
        {#if selected.location}<div>
            <dt>Room</dt>
            <dd>{selected.location}</dd>
          </div>{/if}
      </dl>
      {#if selected.description}<p>{selected.description}</p>{/if}
      <Button
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onclick={(event) => openApp(event, url)}
      >
        {selected.kind === "deadline" && selected.url
          ? "Open assignment in Classroom"
          : `Open ${source.name}`}
        <ExternalLink size={15} aria-hidden="true" />
      </Button>
      {#if linkError}<p class="error" role="alert">{linkError}</p>{/if}
    </div>
  {/if}
</Dialog>

<style>
  .planner {
    display: grid;
    grid-template-columns: 15rem minmax(0, 1fr);
    min-height: 100dvh;
  }
  main {
    width: min(100%, 80rem);
    min-width: 0;
    padding: var(--space-6) var(--space-8) var(--space-8);
  }
  .home-view {
    min-height: 100dvh;
    width: min(100%, 105rem);
    justify-self: center;
  }
  .topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.7rem 1rem;
    flex-wrap: wrap;
    margin-bottom: var(--space-4);
  }
  .topbar.home {
    min-height: 4.75rem;
    padding: 0.85rem var(--space-5);
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    background-color: var(--surface);
    background-image: linear-gradient(90deg, var(--surface) 48%, transparent),
      repeating-radial-gradient(ellipse at 107% 0%, transparent 0 24px, var(--schedule-rule) 25px 26px, transparent 27px 44px);
  }
  h1 {
    font-size: var(--text-2xl);
    line-height: 1.13;
    overflow-wrap: anywhere;
  }
  .dashboard-context {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: .25rem .8rem;
    margin-top: .4rem;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .teaching-week {font-weight:650}
  .hello {
    min-width: 0;
  }
  .hello p,
  .footnote {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
    margin-top: 0.35rem;
  }
  .header-actions {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    flex-wrap: wrap;
  }
  .phone-session {
    display: none;
  }
  .leave {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.4rem 0.55rem;
    min-height: 2.25rem;
    border: 1px solid var(--control-border);
    border-radius: var(--radius-control);
    background: var(--surface);
    color: var(--foreground);
    font-size: var(--text-xs);
    font-weight: 600;
    text-decoration: none;
  }
  .panel {
    min-width: 0;
    border: 1px solid var(--border);
    border-radius: var(--radius-panel);
    padding: var(--space-4);
    background: var(--surface);
  }
  .panel + .panel {margin-top:var(--space-4)}
  .dashboard-grid {
    display:grid;
    grid-template-columns:minmax(0,1.5fr) minmax(15.5rem,1fr);
    gap:var(--space-4);
    align-items:start;
  }
  .home-lower {display:grid;gap:var(--space-4);min-width:0}
  .home-lower > .panel {margin:0}
  .home-week,.next-panel,.home-record {padding:var(--space-4)}
  .home-week h2,.next-panel h2,.home-record :global(h2) {font-size:var(--text-lg);letter-spacing:-.02em}
  .week-title {display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:.3rem .6rem}
  .week-title span,.week-strip span {color:var(--muted-foreground);font-size:var(--text-xs)}
  .calendar-context {
    margin-top:var(--space-3);
    display:flex;
    align-items:center;
    gap:.3rem .7rem;
    flex-wrap:wrap;
    padding:0.35rem .65rem;
    border-radius:var(--radius-control);
    background:var(--background);
  }
  .today-label {font-size:var(--text-xs);font-weight:650}
  .today-counts {display:flex;align-items:center;gap:.15rem .6rem;flex-wrap:wrap}
  .today-counts a {min-height:1.7rem;display:inline-flex;align-items:baseline;gap:.25rem;font-size:var(--text-sm);font-weight:700;text-decoration:none}
  .today-counts a:hover {text-decoration:underline}
  .today-counts span,.quiet {font-size:var(--text-xs);font-weight:500;color:var(--muted-foreground)}
  .past-due,.past-due span {color:var(--destructive)}
  .home-week-grid,.calendar-legend {display:none}
  .week-strip {display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.15rem;margin-block:var(--space-3)}
  .week-strip button {min-height:2.75rem;display:grid;place-content:center;padding-inline:0;text-align:center;border:1px solid transparent;border-radius:var(--radius-control)}
  .week-strip button[aria-current] {background:var(--primary);color:var(--primary-foreground)}
  .week-strip button[aria-current] span {color:inherit}
  .week-strip button:not([aria-current]):hover {background:var(--muted)}
  .today-events {list-style:none;margin:0;padding:0}
  .today-events li {border-top:1px solid var(--border)}
  .today-events button {display:grid;grid-template-columns:2.8rem minmax(0,1fr) auto;align-items:center;gap:.4rem;width:100%;min-height:2.6rem;text-align:start;font-size:var(--text-xs)}
  .today-events button:hover,.summary-event:hover,.next-link:hover {background:var(--muted)}
  .today-events strong,.summary-event strong {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .today-events button span {color:var(--muted-foreground)}
  .today-events .due-kind {color:var(--deadline-ink)}
  .quiet {padding-block:.65rem}
  .next-rows {margin-top:var(--space-2)}
  .next-row {display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:start;gap:var(--space-2);padding-block:var(--space-2)}
  .next-row + .next-row {border-top:1px solid var(--border)}
  .next-row:last-child {padding-bottom:0}
  .next-icon,.next-link {display:grid;place-items:center;width:2rem;height:2rem;border-radius:var(--radius-control)}
  .next-icon {background:var(--muted);color:var(--primary)}
  .next-icon.assignment {background:var(--deadline-tint);color:var(--deadline-ink)}
  .next-label,.summary-event span,.summary-empty {color:var(--muted-foreground);font-size:var(--text-xs)}
  .next-label {font-weight:650}
  .summary-event {display:grid;text-align:start;gap:.1rem;width:100%;padding:0;border-radius:.25rem;font-size:var(--text-sm)}
  .summary-event span {overflow-wrap:anywhere}
  .home-record :global(.chart) {max-width:24rem}
  .calendar-switch {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 0.8rem;
  }
  .calendar-switch button {
    min-height: 2.5rem;
    padding-inline: 0.75rem;
    border-radius: var(--radius-control);
    font-size: var(--text-sm);
  }
  .calendar-switch button[aria-pressed="true"] {
    background: var(--muted);
    font-weight: 650;
  }
  .notice {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    margin-bottom: var(--space-4);
    padding: 0.7rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    background: var(--surface);
    font-size: var(--text-sm);
  }
  .header-actions :global(.spin) {
    animation: spin 900ms linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  .waiting {
    display: grid;
    place-content: center;
    gap: 0.75rem;
    min-height: 70dvh;
    text-align: center;
  }
  .details,
  .details dl {
    display: grid;
    gap: var(--space-3);
  }
  .details dl {
    margin: 0;
  }
  .details dl > div {
    display: grid;
    grid-template-columns: 5rem minmax(0, 1fr);
    gap: var(--space-3);
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--border);
  }
  .details dt {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  .details dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .details :global(.mia-button) {
    justify-self: start;
  }
  .error {
    color: var(--destructive);
    font-size: var(--text-sm);
  }
  @media (min-width: 48rem) {
    .planner.rail-collapsed {
      grid-template-columns: 4.25rem minmax(0, 1fr);
    }
  }
  @media (max-width: 63.99rem) {
    main {padding-inline:var(--space-5)}
    .home-view {padding-block:var(--space-4)}
    .dashboard-grid,.home-lower {gap:var(--space-3)}
    .home-week,.next-panel,.home-record {padding:.7rem .85rem}
    .home-record :global(.record) {gap:.35rem}
    .home-record :global(figcaption),.home-record :global(.record dl > div) {padding-block:.3rem}
  }
  @media (max-width: 47.99rem) {
    .planner {grid-template-columns:minmax(0,1fr)}
    main {padding:var(--space-3) var(--space-3) calc(4.25rem + env(safe-area-inset-bottom))}
    .home-view {padding-block:var(--space-3) calc(4.25rem + env(safe-area-inset-bottom))}
    .phone-session {display:block}
    .topbar {margin-bottom:var(--space-3)}
    .topbar.home {padding:.65rem .85rem}
    .dashboard-grid {grid-template-columns:minmax(0,1fr)}
    .today-events li:nth-child(n + 3) {display:none}
    .home-record :global(.chart) {max-width:17rem}
  }
  @media (min-width: 65rem) and (min-height: 43rem) {
    .dashboard-grid {grid-template-columns:minmax(0,2fr) minmax(18rem,1fr)}
    .home-week-grid {display:block;--compact-grid-height:clamp(12rem,calc(100dvh - 18.5rem),39rem)}
    .week-strip,.today-events {display:none}
    .calendar-legend {display:flex;gap:1rem;align-items:center;margin-top:var(--space-4);color:var(--muted-foreground);font-size:var(--text-xs)}
    .calendar-legend span {display:inline-flex;align-items:center;gap:.4rem}
    .calendar-legend i {width:.65rem;height:.65rem;border:1px solid var(--class-edge);background:var(--class-tint);border-radius:.15rem}
    .calendar-legend i.due-key {border-color:var(--deadline-ink);background:var(--deadline-tint)}
    .calendar-zone {margin-inline-start:auto}
  }
  @media (max-width:22.5rem) {
    .topbar.home:has(.leave) {position:relative;padding-inline-end:2.9rem}
    .topbar.home:has(.leave) .header-actions {position:absolute;inset-block-start:.5rem;inset-inline-end:.5rem}
    .today-counts {column-gap:.45rem}
    .today-counts span {font-size:.75rem}
    .home-record :global(.chart) {max-width:13.5rem}
  }
  @media (forced-colors: active) {
    .topbar.home {
      background-image: none;
    }
  }
</style>
