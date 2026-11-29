<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { openUrl } from "@tauri-apps/plugin-opener";
  import { onMount, untrack } from "svelte";
  import { ExternalLink, LogOut, RefreshCw } from "@lucide/svelte";
  import { AuthSession } from "$lib/auth.svelte";
  import Agenda from "$lib/dashboard/Agenda.svelte";
  import DueList from "$lib/dashboard/DueList.svelte";
  import Account from "$lib/dashboard/Account.svelte";
  import Rail from "$lib/dashboard/Rail.svelte";
  import RecordPanel from "$lib/dashboard/RecordPanel.svelte";
  import ServiceLinks from "$lib/dashboard/ServiceLinks.svelte";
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
  const events = $derived(
    demo
      ? createSampleEvents(today)
      : [
          ...(timeline ? assignmentEvents(timeline) : []),
          ...(courses ? classEvents(courses, today) : []),
        ].sort((a, b) => eventTimestamp(a) - eventTimestamp(b)),
  );
  const assignments = $derived(
    events.filter((event) => event.kind === "deadline"),
  );
  const upcoming = $derived(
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
  const nextClass = $derived(
    events.find(
      (event) => event.kind === "class" && eventTimestamp(event) >= now,
    ),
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
    (classroomState === "connected" ||
      miaState === "connected" ||
      skemState === "connected") &&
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

  // The rail's Today and Week links switch the agenda view.
  $effect(() => {
    const hash = page.url.hash;
    untrack(() => {
      if (hash === "#week") agendaView = "week";
      else if (hash === "#agenda") agendaView = "today";
    });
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
  <title>Dashboard · MIA++</title>
  <meta
    name="description"
    content="Your classes, deadlines and academic record in MIA++."
  />
</svelte:head>

<a class="skip-link" href="#dashboard">Skip to dashboard</a>
<div class="planner">
  <Rail {auth} {demo} {ready} view={agendaView} />
  <main id="dashboard">
    {#if ready}
      <div class="topbar">
        <div class="hello">
          <h1>{demo ? "Sample dashboard" : greeting}</h1>
          {#if demo}
            <p>
              This preview uses made-up classes and deadlines. Sign in from the
              desktop app to see your own.
            </p>
          {:else if nextClass}
            <p>
              Next class:
              <button
                type="button"
                class="inline-link"
                onclick={() => showDetails(nextClass)}>{nextClass.title}</button
              >
              {relativeDay(nextClass.date)} at
              <time class="num">{nextClass.time}</time>{#if nextClass.location}
                in {nextClass.location}{/if}.
            </p>
          {/if}
        </div>
        <div class="phone-session">
          {#if demo}
            <a class="leave" href="/login"
              ><LogOut size={16} aria-hidden="true" />Leave sample</a
            >
          {:else}
            <Account {auth} placement="header" />
          {/if}
        </div>
        {#if !demo}
          <div class="refresh">
            {#if timeline}<small
                >Updated <time class="num"
                  >{formatJakartaTime(
                    new Date(timeline.refreshedAt * 1000),
                  )}</time
                ></small
              >{/if}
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
          </div>
        {/if}
      </div>

      {@render syncNotices()}

      <div class="workspace">
        <div class="agenda-panel" id="agenda">
          <span id="week" class="anchor" aria-hidden="true"></span>
          <Agenda
            {events}
            {today}
            {now}
            bind:selected={selectedDay}
            bind:view={agendaView}
            {firstDate}
            {lastDate}
            unavailable={!demo && !timeline && !courses}
            onselect={showDetails}
          />
          {#if courses?.some((course) => course.jadwal_berulang.length)}
            <p class="footnote">
              Regular MIA class times are repeated for the current week. Check
              MIA for changes.
            </p>
          {/if}
        </div>

        <div class="side">
          <DueList
            {overdue}
            {upcoming}
            {today}
            loaded={demo || !!timeline}
            status={classroomStatus || "Classroom deadlines are unavailable."}
            pastLabel={demo ? "" : " in the last 14 days"}
            onselect={showDetails}
          />
          <RecordPanel
            {demo}
            sample={academicSample}
            {progress}
            progressNote={progressError ||
              (academic.loading && !progress
                ? "Loading your record from MIA…"
                : "")}
            skem={skem.data}
            skemNote={!demo && (skem.error || skemState === "failed")
              ? skem.error ||
                "Kemahasiswaan needs to reconnect. Open your account to retry."
              : skem.loading && !skem.data
                ? "Loading SKEM from Kemahasiswaan…"
                : ""}
            skemUrl={itsApps[3].url}
            onopen={openApp}
          />
          <ServiceLinks
            error={linkError && !detailsOpen ? linkError : ""}
            onopen={openApp}
          />
        </div>
      </div>
    {:else}
      <div class="waiting" role="status">
        <h1>{routeError || "Opening your dashboard…"}</h1>
        {#if routeError}<a href="/login">Back to sign-in</a>{/if}
      </div>
    {/if}
  </main>
</div>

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
    {#if classroomState === "failed" || classroom.error}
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
    {#if miaState === "failed" || academic.error || scheduleError}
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
    min-width: 0;
    width: min(100%, 92rem);
    padding: var(--space-6) var(--space-8) var(--space-12);
  }
  .topbar {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-4);
    flex-wrap: wrap;
    margin-bottom: var(--space-6);
  }
  .hello {
    display: grid;
    gap: var(--space-1);
    max-width: 65ch;
  }
  h1 {
    font-size: var(--text-xl);
  }
  .hello p {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  .inline-link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--primary);
    font-weight: 700;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.2em;
  }
  .phone-session {
    display: none;
  }
  .leave {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--control-border);
    border-radius: var(--radius-control);
    background: var(--surface);
    color: var(--foreground);
    font-size: var(--text-sm);
    font-weight: 600;
    text-decoration: none;
  }
  .refresh {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .refresh :global(.spin) {
    animation: spin 900ms linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  .notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    flex-wrap: wrap;
    margin-bottom: var(--space-4);
    padding: var(--space-3) var(--space-4);
    border: 1px solid color-mix(in oklch, var(--destructive), transparent 55%);
    border-radius: var(--radius-control);
    background: var(--surface);
    font-size: var(--text-sm);
  }
  .workspace {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 21rem;
    align-items: start;
    gap: var(--space-10);
  }
  .agenda-panel {
    --axis-hour: 3.5rem;
    position: relative;
    min-width: 0;
    padding: var(--space-6);
    border: 1px solid var(--border);
    border-radius: var(--radius-panel);
    background: var(--surface);
    scroll-margin-top: var(--space-6);
  }
  .anchor {
    position: absolute;
    top: 0;
    scroll-margin-top: var(--space-6);
  }
  .footnote {
    margin-top: var(--space-4);
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .side {
    display: grid;
    gap: var(--space-8);
    position: sticky;
    top: var(--space-6);
  }
  .side > :global(section + section) {
    padding-top: var(--space-8);
    border-top: 1px solid var(--border);
  }
  .side :global(section) {
    scroll-margin-top: var(--space-6);
  }
  .waiting {
    display: grid;
    place-content: center;
    gap: var(--space-3);
    min-height: 70dvh;
    text-align: center;
  }
  .details {
    display: grid;
    gap: var(--space-4);
  }
  .details dl {
    display: grid;
    margin: 0;
  }
  .details dl > div {
    display: grid;
    grid-template-columns: 5rem minmax(0, 1fr);
    gap: var(--space-3);
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--border);
  }
  .details dt {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  .details dd {
    margin: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .details p {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
    max-width: 60ch;
  }
  .details :global(.mia-button) {
    justify-self: start;
  }
  .error {
    color: var(--destructive);
    font-size: var(--text-sm);
  }

  @media (max-width: 79.99rem) {
    .planner {
      grid-template-columns: 5.5rem minmax(0, 1fr);
    }
    .workspace {
      grid-template-columns: minmax(0, 1fr) 18rem;
      gap: var(--space-6);
    }
  }
  @media (max-width: 63.99rem) {
    main {
      padding-inline: var(--space-6);
    }
    .workspace {
      grid-template-columns: minmax(0, 1fr);
    }
    .side {
      position: static;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      column-gap: var(--space-8);
    }
    .side > :global(section + section) {
      padding-top: 0;
      border-top: 0;
    }
  }
  @media (max-width: 47.99rem) {
    .planner {
      grid-template-columns: minmax(0, 1fr);
    }
    .topbar {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-items: start;
      gap: var(--space-3);
    }
    .phone-session {
      display: block;
      justify-self: start;
    }
    .refresh {
      grid-column: 1 / -1;
    }
    main {
      padding: var(--space-5) var(--space-4)
        calc(5.5rem + env(safe-area-inset-bottom));
    }
    .agenda-panel {
      padding: var(--space-4);
      margin-inline: calc(-1 * var(--space-2));
    }
    .side {
      grid-template-columns: minmax(0, 1fr);
    }
    .side > :global(section + section) {
      padding-top: var(--space-8);
      border-top: 1px solid var(--border);
    }
  }
</style>
