<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import { lineStyle } from "$lib/components/course/courses.svelte";
  import Badge from "$lib/components/ui/Badge.svelte";
  import Button from "$lib/components/ui/Button.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { stillOpen } from "$lib/workspace/assignments/status";
  import { addDays, eventTimestamp, formatDay } from "$lib/workspace/data";
  import {
    classLoad,
    courseOf,
    dayLabel,
    duration,
    endTimestamp,
    formatMinutes,
    longDate,
    relativeTime,
  } from "$lib/workspace/format";
  import PageHeader from "$lib/workspace/shell/PageHeader.svelte";
  import SyncNotices from "$lib/workspace/shell/SyncNotices.svelte";
  import DayRibbon from "$lib/workspace/today/DayRibbon.svelte";
  import Departures from "$lib/workspace/today/Departures.svelte";
  import DueSoon from "$lib/workspace/today/DueSoon.svelte";
  import AttendanceWatch from "$lib/workspace/today/AttendanceWatch.svelte";
  import Announcements from "$lib/workspace/today/Announcements.svelte";
  import {
    checkedIn,
    liveTitle,
    openForCheckIn,
  } from "$lib/workspace/presensi/checkin";
  import { getWorkspace } from "$lib/workspace/workspace.svelte";

  const ws = getWorkspace();
  $effect(() => ws.ensureTeachingWeek());

  // Links from the previous single-page layout keep working.
  const legacy: Record<string, string> = {
    "#presensi": "/presensi",
    "#agenda": "/schedule",
    "#week": "/schedule",
    "#assignments": "/assignments",
    "#due": "/assignments",
    "#skem": "/record",
    "#record": "/record",
  };
  $effect(() => {
    const target = legacy[page.url.hash];
    if (target) void goto(target, { replaceState: true });
  });

  const todayItems = $derived(
    ws.events.filter((event) => event.date === ws.today),
  );
  /** Today ends at tomorrow; planning the rest of the week is Schedule's job. */
  const tomorrow = $derived(addDays(ws.today, 1));
  // Semester-wide, so Sunday's tomorrow is next week's Monday.
  const tomorrowItems = $derived(
    ws.calendarEvents.filter((event) => event.date === tomorrow),
  );
  const tomorrowLoad = $derived(classLoad(tomorrowItems));
  function planWeek() {
    ws.schedule.date = ws.today;
    ws.schedule.view = "timeline";
    void goto("/schedule");
  }
  /** The next class or deadline still to act on; submitted work is done. */
  const nextToday = $derived(
    todayItems.find(
      (event) =>
        eventTimestamp(event) > ws.now &&
        (event.kind !== "deadline" || stillOpen(event)),
    ),
  );
  const todayLoad = $derived(classLoad(todayItems));
  const classCount = $derived(todayLoad.count);
  /** Today's deadlines with something still to do; submitted ones are done. */
  const dueCount = $derived(
    todayItems.filter((event) => event.kind === "deadline" && stillOpen(event))
      .length,
  );
  const doneCount = $derived(todayLoad.deadlines - dueCount);
  /** "3 classes (6 h 40 min)": how many, and how long in class. */
  function classesLabel(load: { count: number; minutes: number }) {
    const count = `${load.count} ${load.count === 1 ? "class" : "classes"}`;
    return load.minutes ? `${count} (${formatMinutes(load.minutes)})` : count;
  }
  const todaySummary = $derived(
    `${classesLabel(todayLoad)} · ${
      !dueCount && doneCount
        ? `${doneCount} submitted`
        : `${dueCount} ${dueCount === 1 ? "deadline" : "deadlines"}`
    }`,
  );
  const tomorrowSummary = $derived(
    [
      tomorrowLoad.count ? classesLabel(tomorrowLoad) : "",
      tomorrowLoad.deadlines
        ? `${tomorrowLoad.deadlines} ${tomorrowLoad.deadlines === 1 ? "deadline" : "deadlines"}`
        : "",
    ]
      .filter(Boolean)
      .join(" · "),
  );
  /** The one thing to know first: what is on, or the next class or deadline. */
  const lead = $derived.by(() => {
    const current = ws.currentClass;
    if (current?.date === ws.today)
      return {
        event: current,
        status: "On now",
        countdown: `${relativeTime(endTimestamp(current), ws.now).replace("in ", "")} left`,
      };
    if (nextToday)
      return {
        event: nextToday,
        status: nextToday.kind === "class" ? "Next class" : "Next deadline",
        countdown:
          (nextToday.kind === "deadline" ? "Due " : "") +
          relativeTime(eventTimestamp(nextToday), ws.now),
      };
    const next = ws.nextClass;
    if (next)
      return {
        event: next,
        status: `${classCount ? "No more classes today" : "No classes today"}. Next class ${dayLabel(next.date, ws.today).toLowerCase()}`,
        countdown: relativeTime(eventTimestamp(next), ws.now),
      };
    return { event: undefined, status: "", countdown: "" };
  });
  const loadingSchedule = $derived(
    ws.classesLoading && ws.deadlinesLoading && !ws.events.length,
  );
  const lectureWeek = $derived(
    ws.teachingWeek == null
      ? ""
      : ws.teachingWeek > 0
        ? `Lecture week ${ws.teachingWeek}`
        : "Outside the lecture period",
  );
  const pastCount = $derived(
    ws.pastDeadlines.filter((event) => event.date >= addDays(ws.today, -14))
      .length,
  );
  const greeting = $derived.by(() => {
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        hourCycle: "h23",
      }).format(new Date(ws.now)),
    );
    const first = ws.demo ? "" : ws.auth.status.name?.trim().split(/\s+/)[0];
    const part = hour < 11 ? "morning" : hour < 15 ? "afternoon" : "evening";
    return first ? `Good ${part}, ${first}` : "";
  });
</script>

<PageHeader title="Today">
  {#snippet context()}
    <time datetime={ws.today}>{formatDay(ws.today, longDate)}</time>
    {#if lectureWeek}<span class="sep" aria-hidden="true">·</span><span
        >{lectureWeek}</span
      >{/if}
    {#if greeting}<span class="sep" aria-hidden="true">·</span><span
        >{greeting}</span
      >{/if}
  {/snippet}
  {#snippet actions()}
    {#if ws.demo}
      <Badge icon="info">Sample data</Badge>
    {:else}
      <Button
        size="sm"
        variant="ghost"
        icon="arrows-clockwise"
        loading={ws.refreshing}
        disabled={!ws.canRefresh}
        onclick={() => ws.refresh()}>Refresh</Button
      >
    {/if}
  {/snippet}
</PageHeader>

<div class="today-frame">
  <div class="today">
    <div class="primary">
      <SyncNotices services={["classroom", "mia", "week", "attendance"]} />

      <section
        class={["day-panel", lead.event && "course-tone glow"]}
        style={lead.event ? lineStyle(courseOf(lead.event)) : undefined}
        aria-labelledby="lead-title"
      >
        {#if loadingSchedule}
          <div class="lead" aria-hidden="true">
            <span class="skeleton" style="width: 55%; height: 1.5rem"></span>
            <span class="skeleton" style="width: 35%; height: 0.875rem"></span>
          </div>
          <h2 id="lead-title" class="sr-only">Loading today's schedule</h2>
        {:else if lead.event && lead.status}
          <button
            type="button"
            class="lead"
            onclick={() => lead.event && ws.openEvent(lead.event)}
          >
            <span class="lead-main">
              <span class="lead-title-row">
                <CourseTag name={courseOf(lead.event)} />
                <h2 id="lead-title">{lead.event.title}</h2>
              </span>
              <span class="lead-meta num">
                <span class="status">{lead.status}</span>
                <span aria-hidden="true">·</span>
                {#if lead.event.kind === "deadline"}
                  {`Due ${lead.event.time} WIB`}
                  <span aria-hidden="true">·</span>
                  {lead.event.course}
                {:else}
                  {lead.event.endTime
                    ? `${lead.event.time}–${lead.event.endTime}`
                    : lead.event.time} WIB
                  {#if lead.event.location}<span aria-hidden="true">·</span>
                    <span class="plate">{lead.event.location}</span>{/if}
                  {#if lead.event.endTime}<span aria-hidden="true">·</span>
                    {duration(lead.event.time, lead.event.endTime)}{/if}
                {/if}
              </span>
            </span>
            <span class="countdown num">{lead.countdown}</span>
          </button>
        {:else}
          <div class="lead quiet">
            <span class="lead-main">
              <h2 id="lead-title">
                {ws.classesReady
                  ? "Nothing coming up this week"
                  : "Your timetable is unavailable"}
              </h2>
              <span class="lead-meta">
                {ws.classesReady
                  ? "No classes or deadlines are left in the next few days."
                  : "Reconnect MIA from the notice above to see your classes."}
              </span>
            </span>
          </div>
        {/if}
        {#if ws.live && openForCheckIn(ws.live)}
          <div class="check-in">
            <Icon name="user-check" size={20} />
            <p>
              <strong>Check-in is open</strong>
              <span>for {liveTitle(ws.live)} in Presensi</span>
            </p>
            <Button
              size="sm"
              variant="primary"
              onclick={() => (ws.checkInOpen = true)}>Check in</Button
            >
          </div>
        {:else if ws.live && checkedIn(ws.live)}
          <p class="checked-in">
            <Icon name="check-circle" weight="fill" size={16} />
            Checked in to {liveTitle(ws.live)}
          </p>
        {/if}
        {#if todayItems.length}
          <DayRibbon
            events={todayItems}
            now={ws.now}
            onselect={(event) => ws.openEvent(event)}
          />
        {/if}
      </section>

      <section class="block" aria-labelledby="board-title">
        <header class="block-head">
          <h2 id="board-title">Today's schedule</h2>
          {#if todayItems.length}
            <span class="count num">{todaySummary}</span>
          {/if}
        </header>
        {#if loadingSchedule}
          <div
            class="skeleton-rows"
            role="status"
            aria-label="Loading schedule"
          >
            {#each [62, 48, 70] as width (width)}
              <div class="skeleton-row">
                <span class="skeleton" style="width: 2.75rem; height: 1rem"
                ></span>
                <span class="skeleton" style="width: {width}%; height: 1rem"
                ></span>
              </div>
            {/each}
          </div>
        {:else if todayItems.length}
          <Departures
            events={todayItems}
            now={ws.now}
            next={nextToday}
            label="Today's classes and deadlines"
            onselect={(event) => ws.openEvent(event)}
          />
        {:else}
          <EmptyState icon="calendar-check" title="Nothing scheduled today">
            {ws.classesReady && ws.deadlinesReady
              ? "No classes or deadlines fall on today. Plan ahead in Schedule."
              : "Some services have not loaded, so today may be incomplete."}
            {#snippet action()}
              <Button size="sm" href="/schedule" icon="calendar-dots"
                >Open schedule</Button
              >
            {/snippet}
          </EmptyState>
        {/if}
      </section>

      <section class="block" aria-labelledby="tomorrow-title">
        <header class="block-head">
          <h2 id="tomorrow-title">
            Tomorrow
            <span class="count"
              >{formatDay(tomorrow, {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}</span
            >
          </h2>
          {#if tomorrowItems.length}
            <span class="count num">{tomorrowSummary}</span>
          {/if}
        </header>
        {#if tomorrowItems.length}
          <Departures
            dense
            events={tomorrowItems}
            now={ws.now}
            label={`Classes and deadlines on ${formatDay(tomorrow, longDate)}`}
            onselect={(event) => ws.openEvent(event)}
          />
        {:else if !loadingSchedule}
          <p class="quiet-line">Nothing scheduled tomorrow.</p>
        {/if}
        <button type="button" class="plan-week" onclick={planWeek}>
          Plan the rest of the week in Schedule
          <Icon name="arrow-right" size={12} />
        </button>
      </section>
    </div>

    <aside class="rail" aria-label="Deadlines, announcements and attendance">
      <section class="block" aria-labelledby="due-title">
        <header class="block-head">
          <h2 id="due-title">Due this week</h2>
          <a class="more" href="/assignments"
            >All <Icon name="arrow-right" size={12} /></a
          >
        </header>
        {#if ws.deadlinesLoading && !ws.deadlines.length}
          <div
            class="skeleton-rows"
            role="status"
            aria-label="Loading deadlines"
          >
            {#each [80, 64, 72] as width (width)}
              <span class="skeleton" style="width: {width}%; height: 0.875rem"
              ></span>
            {/each}
          </div>
        {:else if !ws.deadlinesReady}
          <p class="quiet-line">Classroom deadlines are unavailable.</p>
        {:else}
          <DueSoon
            upcoming={ws.upcomingDeadlines}
            today={ws.today}
            now={ws.now}
            onselect={(event) => ws.openEvent(event)}
          />
          {#if !ws.upcomingDeadlines.some((event) => event.date < addDays(ws.today, 7))}
            <p class="quiet-line">
              {#if ws.classroomDetailsLoading}
                Checking Classroom for more deadlines…
              {:else}
                <Icon name="check-circle" size={14} /> No deadlines in the next 7
                days.
              {/if}
            </p>
          {/if}
          {#if pastCount}
            <a class="past-link" href="/assignments?filter=past">
              {pastCount}
              {pastCount === 1 ? "deadline" : "deadlines"} passed in the last 14 days
              <Icon name="arrow-right" size={12} />
            </a>
          {/if}
          {#if ws.datelessDeadlines.length}
            {@const n = ws.datelessDeadlines.length}
            <a class="past-link" href="/assignments">
              {n}
              {n === 1 ? "assignment has" : "assignments have"} no due date in Classroom
              <Icon name="arrow-right" size={12} />
            </a>
          {/if}
        {/if}
      </section>

      <Announcements />

      <AttendanceWatch />
    </aside>
  </div>
</div>

<style>
  /*
    The page follows the width it actually has (sidebar open or collapsed):
    one column, then the day (board, then tomorrow) beside the rail. Today
    ends at tomorrow; the week belongs to Schedule.
  */
  .today-frame {
    container-type: inline-size;
  }
  .today {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "primary" "rail";
    align-items: start;
    gap: var(--space-6) var(--space-8);
    max-width: 96rem;
    padding: var(--space-4) var(--page-gutter) 0;
  }
  .primary {
    grid-area: primary;
  }
  .primary,
  .rail {
    display: grid;
    gap: var(--space-6);
    min-width: 0;
  }
  .rail {
    grid-area: rail;
    gap: var(--space-5);
  }
  .block-head .count {
    margin-inline-start: var(--space-1-5);
    font-weight: 400;
  }
  .plan-week {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: var(--space-1);
    min-height: 1.5rem;
    padding: var(--space-1) var(--row-inset);
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
    cursor: pointer;
  }
  .plan-week:hover {
    color: var(--fg);
  }
  @container (min-width: 40rem) and (max-width: 61.99rem) {
    .today .rail {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-8);
    }
  }
  @container (min-width: 62rem) {
    .today {
      grid-template-columns: minmax(0, 1fr) 19rem;
      grid-template-areas: "primary rail";
    }
    .rail {
      position: sticky;
      top: calc(var(--header-height) + var(--space-5));
    }
  }
  .sep {
    color: var(--fg-faint);
  }
  .day-panel {
    display: grid;
    gap: var(--space-4);
    padding: var(--panel-pad);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  /* The lead course tints the panel in its line colour, faint, from the
     corner its countdown sits in. */
  .day-panel.glow {
    --glow: 13%;
    background:
      radial-gradient(
        90% 140% at 100% 0%,
        color-mix(in oklch, var(--course-solid) var(--glow), transparent),
        transparent 72%
      ),
      var(--surface);
  }
  /* A dark surface needs more of the line colour to read as the same tint. */
  :global(:root[data-theme="dark"]) .day-panel.glow {
    --glow: 22%;
  }
  .lead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    margin: calc(var(--space-2) * -1);
    width: calc(100% + var(--space-4));
    padding: var(--space-2);
    border: 0;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--fg);
    text-align: start;
  }
  div.lead {
    display: grid;
    gap: var(--space-2);
  }
  button.lead:hover {
    background: var(--hover);
  }
  .lead-main {
    display: grid;
    gap: var(--space-1-5);
    min-width: 0;
  }
  /* The tag sits on the title's first line when a long name wraps. */
  .lead-title-row {
    display: flex;
    align-items: baseline;
    gap: var(--space-2-5, 0.625rem);
    min-width: 0;
  }
  .lead h2 {
    margin: 0;
    overflow: hidden;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .quiet h2 {
    white-space: normal;
  }
  .lead-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-1-5);
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .status {
    color: var(--accent-ink);
    font-weight: 500;
  }
  .plate {
    padding: 0 0.3125rem;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xs);
    color: var(--fg);
    font: 500 var(--text-xs) / 1.5 var(--font-mono);
  }
  /* Presensi is waiting for this class's code: the one action that
     cannot wait, set on the accent tint so it reads before the ribbon. */
  .check-in {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2-5) var(--space-3);
    border: 1px solid color-mix(in oklch, var(--accent) 35%, transparent);
    border-radius: var(--radius-md);
    background: var(--accent-soft);
    color: var(--accent-ink);
    animation: rise-in 320ms var(--ease-out) both;
  }
  .check-in p {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 0 var(--space-1-5);
    min-width: 0;
    margin: 0;
    font-size: var(--text-sm);
  }
  .check-in strong {
    font-weight: 600;
  }
  .check-in span {
    color: var(--fg);
  }
  .checked-in {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .checked-in :global(svg) {
    color: var(--success);
  }
  .countdown {
    flex: none;
    color: var(--fg);
    font-size: var(--text-xl);
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  /* Global within Today so rail sections in their own components match. */
  .today :global(.block) {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
  }
  .today :global(.block-head) {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .today :global(.block-head h2) {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .count {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .today :global(.more),
  .past-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .today :global(.more:hover),
  .past-link:hover {
    color: var(--fg);
  }
  /* Links stay at least 24px tall to tap. */
  .today :global(.more),
  .past-link {
    min-height: 1.5rem;
  }
  .past-link {
    padding: var(--space-1) var(--row-inset);
  }
  .quiet-line {
    display: flex;
    align-items: center;
    gap: var(--space-1-5);
    margin: 0;
    padding: var(--space-2) var(--row-inset);
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .skeleton-rows {
    display: grid;
    gap: var(--space-3);
    padding: var(--row-inset);
  }
  .skeleton-row {
    display: flex;
    gap: var(--space-4);
  }
  @media (max-width: 47.99rem) {
    .lead {
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-2);
    }
    .lead h2 {
      white-space: normal;
    }
    .countdown {
      order: -1;
      font-size: var(--text-lg);
    }
  }
</style>
