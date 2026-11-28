<script lang="ts">
  import { goto } from "$app/navigation";
  import { openUrl } from "@tauri-apps/plugin-opener";
  import { onMount, untrack } from "svelte";
  import {
    ArrowRight,
    ArrowUpRight,
    BookOpen,
    CalendarClock,
    CalendarDays,
    ExternalLink,
    PanelsTopLeft,
    ChartNoAxesColumn,
    Layers,
    NotebookTabs,
    ChevronRight,
    LogIn,
    RefreshCw,
  } from "@lucide/svelte";
  import { AuthSession } from "$lib/auth.svelte";
  import { page } from "$app/state";
  import Brand from "$lib/ui/Brand.svelte";
  import Account from "$lib/dashboard/Account.svelte";
  import Agenda from "$lib/dashboard/Agenda.svelte";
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
  const sections = [
    { id: "dashboard", label: "Overview", icon: PanelsTopLeft },
    { id: "agenda", label: "Agenda", icon: NotebookTabs },
    { id: "deadlines", label: "Deadlines", icon: CalendarClock },
    { id: "progress", label: "Progress", icon: ChartNoAxesColumn },
    { id: "services", label: "Services", icon: Layers },
  ];
  const overdueLimit = 1;
  const upcomingLimit = 2;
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
  let showAllDeadlines = $state(false);
  let selectedDay = $state(jakartaToday());
  let agendaView = $state("today");

  const timeline = $derived(classroom.data);
  const mia = $derived(academic.data);
  const today = $derived(jakartaToday(new Date(now)));
  const demo = $derived(mounted && !auth.native);
  const ready = $derived(
    demo ||
      auth.status.state === "signed_in" ||
      auth.status.state === "signing_out",
  );
  const classroomState = $derived(
    auth.status.apps.find((app) => app.app === "classroom")?.state,
  );
  const miaState = $derived(
    auth.status.apps.find((app) => app.app === "mia")?.state,
  );
  const skemState = $derived(
    auth.status.apps.find((app) => app.app === "kemahasiswaan")?.state,
  );
  const refreshing = $derived(
    classroom.loading || academic.loading || skem.loading,
  );
  const connecting = $derived(
    auth.status.apps.some((app) => app.state === "checking"),
  );
  const sample = $derived(demo ? createSampleEvents(today) : []);
  const courses = $derived(
    mia && "Ok" in mia.schedule ? mia.schedule.Ok : null,
  );
  const progress = $derived(
    mia && "Ok" in mia.progress ? mia.progress.Ok : null,
  );
  const showRecurringNote = $derived(
    courses?.some((course) => course.jadwal_berulang.length),
  );
  const events = $derived(
    demo
      ? sample
      : [
          ...(timeline ? assignmentEvents(timeline) : []),
          ...(courses ? classEvents(courses, today) : []),
        ].sort((a, b) => eventTimestamp(a) - eventTimestamp(b)),
  );
  const assignments = $derived(
    events.filter((event) => event.kind === "deadline"),
  );
  const week = $derived.by(() => {
    const monday = mondayOf(selectedDay);
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(monday, index);
      const count = events.filter((event) => event.date === date).length;
      return { date, count };
    });
  });
  const nextWeek = $derived(
    assignments.filter(
      (event) =>
        eventTimestamp(event) >= now &&
        eventTimestamp(event) <= now + 7 * 86_400_000,
    ),
  );
  const overdue = $derived(
    assignments.filter((event) => eventTimestamp(event) < now).reverse(),
  );
  const name = $derived(auth.status.name?.trim().split(/\s+/)[0]);
  const nextAssignment = $derived(
    assignments.find((event) => eventTimestamp(event) >= now),
  );
  const nextClass = $derived(
    events.find(
      (event) => event.kind === "class" && eventTimestamp(event) >= now,
    ),
  );
  const moreDeadlines = $derived(
    Math.max(0, overdue.length - overdueLimit) +
      Math.max(0, nextWeek.length - upcomingLimit),
  );
  const classroomStatus = $derived(
    classroomState === "checking" || !classroomState
      ? "Connecting to Classroom…"
      : classroomState === "failed"
        ? "Classroom needs to reconnect."
        : classroom.loading
          ? "Refreshing Classroom…"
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
    (classroomState === "connected" ||
      miaState === "connected" ||
      skemState === "connected") &&
      !refreshing &&
      !auth.busy,
  );

  onMount(() => {
    const stop = auth.mount();
    mounted = true;
    const timer = setInterval(updateClock, 30_000);
    return () => {
      clearSources();
      stop();
      clearInterval(timer);
    };
  });

  async function backToLogin() {
    try {
      await goto("/login", { replaceState: true });
    } catch {
      routeError = "Could not open sign-in.";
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
    if (auth.status.state === "signed_in" && skemState === "connected") {
      untrack(() => void skem.load());
    }
  });

  $effect(() => {
    if (auth.status.state !== "signed_in") {
      clearSources();
      detailsOpen = false;
      selected = null;
    }
  });

  function clearSources() {
    classroom.clear();
    academic.clear();
    skem.clear();
  }

  function refresh() {
    if (!canRefresh) return;
    updateClock();
    if (classroomState === "connected") void classroom.load();
    if (miaState === "connected") void academic.load();
    if (skemState === "connected") void skem.load();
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

  function viewDay(date: string) {
    selectedDay = date;
    agendaView = "today";
  }

  function dateLabel(event: AgendaEvent) {
    if (event.date === today) return "Today";
    if (event.date === addDays(today, 1)) return "Tomorrow";
    return formatDay(event.date, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }

  async function openApp(event: MouseEvent, url: string) {
    if (!auth.native) return;
    event.preventDefault();
    linkError = "";
    try {
      await openUrl(url);
    } catch {
      linkError = "Could not open the link in your browser.";
    }
  }
</script>

<svelte:head>
  <title>Dashboard · MIA++</title>
  <meta name="description" content="Your classes and assignments in MIA++." />
</svelte:head>

<a class="skip-link" href="#dashboard">Skip to dashboard</a>
<div class="planner">
  <header class="sidebar">
    <a class="wordmark" href="#dashboard" aria-label="MIA++ overview"
      ><Brand compact /></a
    >
    {#if ready}
      <nav aria-label="Dashboard sections">
        {#each sections as item (item.id)}
          <a
            href={"#" + item.id}
            aria-current={(page.url.hash || "#dashboard") === "#" + item.id
              ? "location"
              : undefined}
            title={item.label}
          >
            <item.icon size={18} strokeWidth={1.7} aria-hidden="true" />
            <span>{item.label}</span>
          </a>
        {/each}
      </nav>
    {/if}
    <div class="session">
      {#if demo}
        <a
          class="exit-preview"
          href="/login"
          title="Leave preview"
          aria-label="Leave preview"
          ><LogIn size={17} aria-hidden="true" /><span>Leave preview</span></a
        >
      {:else if ready}
        <Account {auth} />
      {/if}
    </div>
  </header>
  <main id="dashboard">
    {#if ready}
      <section class="study-desk" aria-labelledby="desk-heading">
        <div class="desk-title">
          <div>
            <p class="desk-context">
              {demo ? "Sample dashboard" : "Student workspace"}
            </p>
            <h1 id="desk-heading">{name ? `Hi, ${name}` : "Study desk"}</h1>
            <p class="today">
              <CalendarDays size={15} aria-hidden="true" />
              {formatDay(today, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              <span class="timezone">WIB</span>
            </p>
          </div>
          {#if !demo}
            <div class="refresh">
              <Button
                variant="secondary"
                size="sm"
                disabled={!canRefresh}
                onclick={refresh}
              >
                <RefreshCw size={14} aria-hidden="true" />
                {refreshing ? "Refreshing…" : "Refresh"}
              </Button>
              {#if timeline}<small
                  >Classroom updated {formatDay(
                    jakartaToday(new Date(timeline.refreshedAt * 1000)),
                    { day: "numeric", month: "short" },
                  )}, {formatJakartaTime(new Date(timeline.refreshedAt * 1000))} WIB</small
                >{/if}
            </div>
          {/if}
        </div>
        <div class="date-picker">
          <p class="month">
            <CalendarDays size={15} aria-hidden="true" />{formatDay(
              selectedDay,
              { month: "long", year: "numeric" },
            )}
          </p>
          <div
            class="week-strip"
            role="group"
            aria-label="Choose an agenda date"
          >
            {#each week as day (day.date)}
              <button
                type="button"
                class:is-selected={selectedDay === day.date}
                aria-current={day.date === today ? "date" : undefined}
                aria-pressed={selectedDay === day.date}
                aria-label={`${formatDay(day.date, { weekday: "long", day: "numeric", month: "long" })}, ${day.count} ${day.count === 1 ? "event" : "events"}`}
                disabled={(firstDate !== undefined && day.date < firstDate) ||
                  (lastDate !== undefined && day.date > lastDate)}
                onclick={() => viewDay(day.date)}
              >
                <span>{formatDay(day.date, { weekday: "short" })}</span>
                <strong>{formatDay(day.date, { day: "numeric" })}</strong>
                <span
                  class="event-dot"
                  class:has-events={day.count > 0}
                  aria-hidden="true"
                ></span>
              </button>
            {/each}
          </div>
        </div>
      </section>

      <section class="up-next" aria-label="Up next">
        <article class="upcoming">
          <div class="upcoming-label">
            <span class="event-icon"
              ><BookOpen size={16} aria-hidden="true" /></span
            >
            <h2>Next class</h2>
          </div>
          {#if nextClass}
            {@render upcomingEvent(nextClass)}
          {:else}
            <p class="upcoming-empty">
              {demo || courses
                ? "No upcoming classes in this timetable"
                : miaState === "failed" || academic.error || scheduleError
                  ? "Class schedule unavailable"
                  : "Loading classes from MIA…"}
            </p>
          {/if}
        </article>

        <article class="upcoming">
          <div class="upcoming-label">
            <span class="event-icon deadline-icon"
              ><CalendarClock size={16} aria-hidden="true" /></span
            >
            <h2>Next deadline</h2>
          </div>
          {#if nextAssignment}
            {@render upcomingEvent(nextAssignment)}
          {:else}
            <p class="upcoming-empty">
              {demo || timeline
                ? "No assignments due in the next 6 weeks"
                : classroomStatus || "Classroom deadlines unavailable"}
            </p>
          {/if}
        </article>
      </section>

      {#if !demo && (classroomState === "failed" || classroom.error)}
        <div class="sync-message" role="status">
          <span
            >{classroom.error || classroomStatus}{timeline && classroom.error
              ? " Showing the last successful refresh."
              : ""}</span
          >
          {#if classroomState === "failed"}
            <Button
              size="sm"
              variant="secondary"
              disabled={auth.busy || connecting}
              onclick={() => auth.action("auth_connect_apps")}>Reconnect</Button
            >
          {:else if classroom.error}
            <Button
              size="sm"
              variant="secondary"
              disabled={classroom.loading || auth.busy}
              onclick={() => classroom.load()}>Try again</Button
            >
          {/if}
        </div>
      {/if}

      <div class="workspace">
        <div class="agenda-column" id="agenda">
          <Agenda
            {events}
            {today}
            bind:selected={selectedDay}
            bind:view={agendaView}
            {firstDate}
            {lastDate}
            unavailable={!demo && !timeline && !courses}
            onselect={showDetails}
          />
          {#if showRecurringNote}<p class="agenda-note">
              Regular MIA class times are shown for the current week.
            </p>{/if}
          {#if !demo && (miaState === "failed" || academic.error || scheduleError)}
            <div class="sync-message" role="status">
              <span
                >{academic.error ||
                  scheduleError ||
                  "MIA needs to reconnect."}</span
              >
              {#if miaState === "failed"}
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={auth.busy || connecting}
                  onclick={() => auth.action("auth_connect_apps")}
                  >Reconnect</Button
                >
              {:else}
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={academic.loading || auth.busy}
                  onclick={() => academic.load()}>Try again</Button
                >
              {/if}
            </div>
          {:else if academic.loading && !courses}
            <p class="agenda-note" role="status">Loading classes from MIA…</p>
          {/if}
        </div>
        <aside>
          <section
            class="panel deadlines"
            id="deadlines"
            aria-labelledby="deadlines-heading"
          >
            <div class="section-heading">
              <h2 id="deadlines-heading">Deadlines</h2>
              {#if demo || timeline}
                <span class="deadline-count">{nextWeek.length} upcoming</span>
              {/if}
            </div>
            {#if overdue.length}
              <h3 class="overdue">Overdue{demo ? "" : " · past 14 days"}</h3>
              {@render deadlineList(
                showAllDeadlines ? overdue : overdue.slice(0, overdueLimit),
              )}
            {/if}
            <h3>Next 7 days</h3>
            {#if nextWeek.length}
              {@render deadlineList(
                showAllDeadlines ? nextWeek : nextWeek.slice(0, upcomingLimit),
              )}
            {:else}
              <p class="muted">
                {demo || timeline
                  ? "Nothing due in the next 7 days."
                  : "Classroom deadlines will appear here."}
              </p>
            {/if}
            {#if moreDeadlines}
              <button
                class="show-deadlines"
                aria-expanded={showAllDeadlines}
                onclick={() => (showAllDeadlines = !showAllDeadlines)}
                >{showAllDeadlines
                  ? "Show fewer"
                  : `Show ${moreDeadlines} more`}</button
              >
            {/if}
          </section>
        </aside>
      </div>

      <div class="panel progress" id="progress">
        <section aria-labelledby="progress-heading">
          <h2 id="progress-heading">Academic progress</h2>
          <dl>
            <div>
              <dt>IPK</dt>
              <dd>
                {demo ? academicSample.ipk : (progress?.ipk?.toFixed(2) ?? "—")}
              </dd>
            </div>
            <div>
              <dt>Earned SKS</dt>
              <dd>
                {demo ? academicSample.earnedSks : (progress?.sks_lulus ?? "—")}
              </dd>
            </div>
            <div>
              <dt>SKS taken</dt>
              <dd>
                {demo ? academicSample.takenSks : (progress?.sks_tempuh ?? "—")}
              </dd>
            </div>
          </dl>
          {#if progressError}<p class="agenda-note" role="status">
              {progressError}
            </p>{/if}
        </section>
        <section aria-labelledby="skem-heading">
          <div class="panel-heading">
            <h2 id="skem-heading">SKEM</h2>
            <a
              href={itsApps[3].url}
              target="_blank"
              rel="noopener noreferrer"
              onclick={(event) => openApp(event, itsApps[3].url)}
            >
              Open Kemahasiswaan <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          <dl>
            <div>
              <dt>SKEM credits</dt>
              <dd>
                {demo
                  ? academicSample.skemCredits
                  : (skem.data?.credits ?? "—")}
              </dd>
            </div>
            <div>
              <dt>IPK SKEM</dt>
              <dd>
                {demo
                  ? academicSample.ipSkem
                  : (skem.data?.ipk?.toFixed(2) ?? "—")}
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                {demo
                  ? academicSample.skemStatus
                  : skem.data?.complete === true
                    ? "Complete"
                    : skem.data?.complete === false
                      ? "In progress"
                      : "—"}
              </dd>
            </div>
          </dl>
          {#if !demo && (skem.error || skemState === "failed")}
            <p class="agenda-note" role="status">
              {skem.error || "Reconnect Kemahasiswaan from your account menu."}
            </p>
          {:else if skem.loading && !skem.data}
            <p class="agenda-note" role="status">Loading SKEM…</p>
          {/if}
        </section>
      </div>

      <section
        class="service-links"
        id="services"
        aria-labelledby="apps-heading"
      >
        <h2 id="apps-heading">ITS services</h2>
        <div class="services">
          {#each itsApps as app (app.name)}
            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              onclick={(event) => openApp(event, app.url)}
            >
              <span><strong>{app.name}</strong><small>{app.detail}</small></span
              >
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          {/each}
        </div>
        {#if linkError && !detailsOpen}<p class="overdue" role="alert">
            {linkError}
          </p>{/if}
      </section>
    {:else}
      <div class="waiting" role="status">
        <h1>{routeError || "Opening your dashboard…"}</h1>
        {#if routeError}<a href="/login">Back to sign-in</a>{/if}
      </div>
    {/if}
  </main>
</div>

{#snippet upcomingEvent(event: AgendaEvent)}
  <button class="next" onclick={() => showDetails(event)}>
    <span>
      <strong>{event.title}</strong>
      <small>
        {dateLabel(event)} &middot; {event.time} WIB{#if event.kind === "class" && event.location}
          {" · "}{event.location}
        {:else if event.kind === "deadline"}
          {" · "}{event.course}
        {/if}
      </small>
    </span>
    <ChevronRight size={17} aria-hidden="true" />
  </button>
{/snippet}

{#snippet deadlineList(items: AgendaEvent[])}
  <ul class="deadline-list">
    {#each items as item (item.id)}
      <li>
        <button onclick={() => showDetails(item)}>
          <span
            ><strong>{item.title}</strong><small
              class:overdue={eventTimestamp(item) < now}
              >{dateLabel(item)}, {item.time} WIB
            </small></span
          >
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

<Dialog
  bind:open={detailsOpen}
  title={selected?.title ?? "Event details"}
  description={selected?.kind === "class"
    ? "Class schedule · WIB"
    : "Classroom assignment · WIB"}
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
              year: "numeric",
            })} · {selected.time}{selected.endTime
              ? `–${selected.endTime}`
              : ""} WIB
          </dd>
        </div>
        {#if selected.location}<div>
            <dt>Location</dt>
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
          ? "Open assignment"
          : `Open ${source.name}`}
        <ExternalLink size={15} aria-hidden="true" />
      </Button>
      {#if linkError}<p class="overdue" role="alert">{linkError}</p>{/if}
    </div>
  {/if}
</Dialog>

<style>
  .planner {
    --rail: 13.5rem;
    display: grid;
    grid-template-columns: var(--rail) minmax(0, 1fr);
    min-height: 100dvh;
  }
  .sidebar {
    position: sticky;
    top: 0;
    align-self: start;
    height: 100dvh;
    z-index: 10;
    display: flex;
    flex-direction: column;
    padding: 2rem 1rem 1.25rem;
    background: var(--pine);
    color: var(--on-pine);
    border-right: 1px solid var(--border);
  }
  .wordmark {
    width: fit-content;
    color: inherit;
    text-decoration: none;
    padding: 0 0.55rem;
  }
  .wordmark :global(img) {
    box-shadow: 0 0 0 1px rgb(230 250 220 / 25%);
    border-radius: 24%;
  }
  nav {
    display: grid;
    gap: 0.25rem;
    margin-top: 3rem;
  }
  nav a,
  .exit-preview {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 2.75rem;
    border-radius: 0.55rem;
    padding: 0.6rem 0.8rem;
    color: var(--pine-muted);
    font-size: 0.85rem;
    font-weight: 540;
    text-decoration: none;
  }
  nav a[aria-current] {
    background: var(--brand);
    color: #193f32;
    font-weight: 680;
  }
  nav a:hover:not([aria-current]),
  .exit-preview:hover {
    background: rgb(255 255 255 / 9%);
    color: var(--on-pine);
  }
  .sidebar :global(:focus-visible) {
    outline-color: var(--on-pine);
  }
  .session {
    display: grid;
    align-content: end;
    gap: 0.5rem;
    margin-top: auto;
    padding-top: 1rem;
    border-top: 1px solid rgb(255 255 255 / 22%);
  }
  main {
    min-width: 0;
    width: min(100%, 88rem);
    margin: 0 auto;
    padding: clamp(1.2rem, 3.25vw, 3.5rem);
    --dashboard-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  }
  .study-desk {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(19rem, 0.95fr);
    align-items: center;
    gap: 1.5rem;
    padding-bottom: 1.4rem;
  }
  .desk-context,
  .month,
  .upcoming-label h2,
  .deadlines h3 {
    font-size: 0.72rem;
    font-weight: 660;
    line-height: 1.5;
    letter-spacing: 0.065em;
    text-transform: uppercase;
  }
  .desk-context,
  .month,
  .today,
  .muted,
  .agenda-note,
  .refresh small,
  dt,
  .deadline-list small,
  .next small {
    color: var(--muted-foreground);
  }
  h1,
  .section-heading h2,
  .progress h2,
  .service-links h2 {
    font-family: var(--display);
    font-weight: 400;
    letter-spacing: -0.035em;
  }
  h1 {
    font-size: clamp(3rem, 4vw, 4.8rem);
    line-height: 1.08;
    margin: 0.45rem 0 0.55rem;
    overflow-wrap: anywhere;
  }
  .today,
  .month,
  .refresh,
  .upcoming-label,
  .section-heading,
  .panel-heading,
  .panel-heading a,
  .services a,
  .next,
  .deadline-list button {
    display: flex;
    align-items: center;
    gap: 0.55rem;
  }
  .today,
  .refresh {
    flex-wrap: wrap;
  }
  .today {
    font-size: 0.85rem;
  }
  .timezone {
    font: 0.73rem var(--font-code);
    border-left: 1px solid var(--border);
    padding-left: 0.55rem;
  }
  .refresh {
    margin-top: 0.75rem;
  }
  .refresh small,
  .muted,
  .agenda-note {
    font-size: 0.8rem;
  }
  .date-picker {
    border-left: 1px solid var(--border);
    padding-left: 1.5rem;
  }
  .month {
    margin-bottom: 0.45rem;
    letter-spacing: 0.04em;
    text-transform: none;
  }
  .week-strip {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 0.2rem;
  }
  .week-strip button {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 0.12rem;
    min-height: 3.9rem;
    min-width: 0;
    border: 1px solid transparent;
    border-radius: 0.65rem;
    color: var(--muted-foreground);
    font-size: 0.73rem;
  }
  .week-strip button:hover {
    background: var(--muted);
  }
  .week-strip button[aria-current="date"] {
    border-color: var(--control-border);
  }
  .week-strip button.is-selected {
    background: var(--pine);
    color: var(--on-pine);
  }
  .week-strip button:disabled {
    opacity: 0.5;
  }
  .week-strip strong {
    font: 600 1.2rem/1.2 var(--font-body);
    color: inherit;
    font-variant-numeric: lining-nums tabular-nums;
  }
  .event-dot {
    width: 0.25rem;
    height: 0.25rem;
    border-radius: 50%;
  }
  .event-dot.has-events {
    background: currentColor;
  }
  .up-next,
  .workspace,
  .progress {
    display: grid;
    gap: 1rem;
  }
  .up-next,
  .progress {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .upcoming {
    position: relative;
    min-width: 0;
    background: var(--accent-soft);
    color: var(--primary);
    padding: 1.1rem 1.15rem;
    border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
    border-radius: var(--radius-panel);
  }
  .upcoming + .upcoming {
    background: var(--deadline-surface);
    color: var(--deadline-ink);
  }
  .upcoming-label {
    gap: 0.5rem;
  }
  .event-icon {
    display: grid;
    place-items: center;
  }
  .next,
  .deadline-list button {
    text-align: left;
    width: 100%;
    justify-content: space-between;
    min-height: 2.75rem;
  }
  .next {
    margin-top: 0.65rem;
    color: var(--foreground);
  }
  .next::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: var(--radius-panel);
  }
  .upcoming:has(.next:hover) {
    border-color: currentColor;
  }
  .next :global(svg),
  .deadline-list :global(svg),
  .services :global(svg) {
    flex: none;
  }
  .next strong,
  .deadline-list strong,
  .services strong {
    display: block;
    overflow-wrap: anywhere;
  }
  .next strong {
    font-size: 1.1rem;
    font-weight: 650;
    line-height: 1.35;
    letter-spacing: -0.025em;
  }
  .next small,
  .deadline-list small,
  .services small {
    display: block;
    margin-top: 0.3rem;
    font-size: 0.76rem;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  .upcoming-empty,
  .sync-message {
    font-size: 0.83rem;
    margin-top: 0.7rem;
  }
  .workspace {
    grid-template-columns: var(--dashboard-columns);
    align-items: start;
    margin-block: 1rem;
  }
  .agenda-column,
  .workspace aside,
  .panel {
    min-width: 0;
  }
  .panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-panel);
    padding: 1.1rem 1.15rem;
  }
  .section-heading,
  .panel-heading {
    justify-content: space-between;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .section-heading h2,
  .progress h2,
  .service-links h2 {
    font-size: 1.6rem;
    line-height: 1.25;
  }
  .deadline-count {
    color: var(--muted-foreground);
    font-size: 0.75rem;
  }
  .deadlines h3 {
    font-size: 0.68rem;
    color: var(--muted-foreground);
    margin: 0.85rem 0 0.15rem;
  }
  .deadlines .overdue,
  .overdue,
  .deadline-list small.overdue {
    color: var(--destructive);
  }
  .deadline-list {
    padding: 0;
    margin: 0;
    list-style: none;
  }
  .deadline-list li + li {
    border-top: 1px solid var(--border);
  }
  .deadline-list button {
    padding: 0.5rem 0.2rem;
    border-radius: 0.3rem;
  }
  .deadline-list strong {
    font-size: 0.865rem;
    font-weight: 620;
  }
  .deadline-list button:hover,
  .services a:hover,
  .show-deadlines:hover {
    background: var(--muted);
  }
  .deadline-list :global(svg) {
    color: var(--muted-foreground);
  }
  .show-deadlines,
  .panel-heading a {
    color: var(--primary);
    font-size: 0.78rem;
    font-weight: 600;
  }
  .show-deadlines {
    border-bottom: 1px solid currentColor;
    margin-top: 0.4rem;
    min-height: 2rem;
  }
  .sync-message {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    background: var(--surface);
  }
  .agenda-note,
  .muted {
    margin-top: 0.5rem;
  }
  .progress {
    background: transparent;
    border-width: 1px 0;
    border-radius: 0;
    padding: 1.35rem 0;
  }
  .progress section + section {
    border-inline-start: 1px solid var(--border);
    padding-inline-start: 1.25rem;
  }
  .progress h2,
  .service-links h2 {
    font-size: 1.35rem;
  }
  .progress dl {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.35rem;
    margin-top: 1rem;
  }
  dt {
    font-size: 0.72rem;
  }
  .progress dd {
    font-size: clamp(1.05rem, 1.55vw, 1.6rem);
    font-weight: 550;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.04em;
    overflow-wrap: anywhere;
  }
  .progress section:last-child dl > div:last-child dd {
    font-size: 0.88rem;
    letter-spacing: 0;
    margin-top: 0.25rem;
  }
  .service-links {
    margin-top: 1.45rem;
  }
  .services {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin-top: 0.5rem;
    gap: 0.5rem;
  }
  .services a {
    justify-content: space-between;
    gap: 0.35rem;
    border-bottom: 1px solid var(--border);
    padding: 0.65rem 0.2rem;
    color: var(--primary);
    text-decoration: none;
  }
  .services strong {
    font-size: 0.85rem;
    font-weight: 600;
  }
  .services small {
    font-size: 0.72rem;
    color: var(--muted-foreground);
  }
  .details {
    font-size: 0.9rem;
  }
  .details dl {
    margin-bottom: 1.25rem;
  }
  .details dl > div {
    display: grid;
    grid-template-columns: 4.5rem minmax(0, 1fr);
    align-items: baseline;
    padding: 0.65rem 0;
    border-bottom: 1px solid var(--border);
  }
  .details dd,
  .details p {
    overflow-wrap: anywhere;
  }
  .details p {
    margin-bottom: 1rem;
  }
  .waiting {
    margin: 18vh 0;
  }
  #agenda,
  #deadlines,
  #progress,
  #services {
    scroll-margin-top: 1rem;
  }
  @media (min-width: 43rem) and (max-width: 69.99rem) {
    .planner {
      --rail: 4.35rem;
    }
    .sidebar {
      padding: 1.45rem 0.55rem 1rem;
      align-items: center;
    }
    nav {
      margin-top: 2rem;
    }
    nav a,
    .exit-preview {
      justify-content: center;
      width: 2.85rem;
    }
    nav span,
    .exit-preview span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .wordmark {
      padding: 0;
    }
    .date-picker {
      padding-left: 0.8rem;
    }
    main {
      padding: 1.45rem 1.15rem;
    }
    .study-desk {
      gap: 0.8rem;
      grid-template-columns: minmax(0, 1fr) minmax(17rem, 1fr);
    }
    .services {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 42.99rem) {
    .planner {
      display: block;
    }
    .sidebar {
      position: relative;
      height: auto;
      display: grid;
      grid-template-columns: 1fr auto;
      padding: 0.8rem 0.8rem 0.4rem;
      gap: 0.6rem;
      border: 0;
    }
    .wordmark {
      padding: 0;
    }
    nav {
      grid-column: 1/-1;
      grid-row: 2;
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      margin: 0;
      gap: 0.1rem;
    }
    nav a {
      justify-content: center;
      flex-direction: column;
      gap: 0.16rem;
      padding: 0.25rem 0.1rem;
      font-size: 0.68rem;
    }
    .session {
      grid-column: 2;
      grid-row: 1;
      display: flex;
      align-items: center;
      border: 0;
      margin: 0;
      padding: 0;
    }
    .exit-preview span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    main {
      padding: 1.25rem 0.9rem;
    }
    .study-desk,
    .workspace,
    .progress {
      grid-template-columns: minmax(0, 1fr);
    }
    .study-desk {
      gap: 1rem;
      padding-bottom: 1rem;
    }
    .date-picker {
      padding: 0;
      border: 0;
    }
    .month {
      margin: 0;
    }
    .week-strip button {
      min-height: 3.4rem;
    }
    .progress section + section {
      padding: 1rem 0 0;
      border: 0;
      border-top: 1px solid var(--border);
    }
    .services {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 30rem) {
    .up-next {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.5rem;
    }
    .upcoming {
      padding: 0.85rem 1rem;
    }
    .next {
      margin-top: 0.3rem;
    }
  }
  @media (forced-colors: active) {
    nav a[aria-current],
    .week-strip button.is-selected {
      border: 2px solid Highlight;
    }
  }
</style>
