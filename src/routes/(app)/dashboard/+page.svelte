<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import { lineStyle } from "$lib/components/course/courses.svelte";
  import CountUp from "$lib/components/ui/CountUp.svelte";
  import Badge from "$lib/components/ui/Badge.svelte";
  import Button from "$lib/components/ui/Button.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import Meter from "$lib/components/ui/Meter.svelte";
  import {
    addDays,
    eventTimestamp,
    formatDay,
    mondayOf,
    type AgendaEvent,
  } from "$lib/workspace/data";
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
  import GradeChange from "$lib/workspace/record/GradeChange.svelte";
  import IpsChart from "$lib/workspace/record/IpsChart.svelte";
  import {
    academicRecord,
    creditTarget,
    currentSks,
    ipkMaximum,
    ipsSummary,
  } from "$lib/workspace/record/record";
  import PageHeader from "$lib/workspace/shell/PageHeader.svelte";
  import SyncNotices from "$lib/workspace/shell/SyncNotices.svelte";
  import DayRibbon from "$lib/workspace/today/DayRibbon.svelte";
  import Departures from "$lib/workspace/today/Departures.svelte";
  import Timeline from "$lib/workspace/schedule/Timeline.svelte";
  import DueSoon from "$lib/workspace/today/DueSoon.svelte";
  import AttendanceWatch from "$lib/workspace/today/AttendanceWatch.svelte";
  import Announcements from "$lib/workspace/today/Announcements.svelte";
  import FreeTime from "$lib/workspace/today/FreeTime.svelte";
  import { getWorkspace } from "$lib/workspace/workspace.svelte";

  const ws = getWorkspace();
  $effect(() => ws.ensureAcademicRecord());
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
  const tomorrow = $derived(addDays(ws.today, 1));
  /** This week Monday to Sunday, for the week-at-a-glance Gantt. */
  const weekDays = $derived(
    Array.from({ length: 7 }, (_, index) => addDays(mondayOf(ws.today), index)),
  );
  const weekByDay = $derived.by(() => {
    const map = new Map<string, AgendaEvent[]>();
    for (const event of ws.events) {
      if (!weekDays.includes(event.date)) continue;
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  });
  function openDay(day: string) {
    ws.schedule.date = day;
    ws.schedule.view = "day";
    void goto("/schedule");
  }
  /** The next six days that have something on them, for planning ahead. */
  const aheadDays = $derived.by(() => {
    const days: { day: string; items: typeof ws.events }[] = [];
    for (let offset = 1; offset <= 6; offset++) {
      const day = addDays(ws.today, offset);
      const items = ws.events.filter((event) => event.date === day);
      if (items.length) days.push({ day, items });
    }
    return days;
  });
  const nextToday = $derived(
    todayItems.find((event) => eventTimestamp(event) > ws.now),
  );
  const todayLoad = $derived(classLoad(todayItems));
  const classCount = $derived(todayLoad.count);
  const dueCount = $derived(todayLoad.deadlines);
  const weekLoad = $derived(classLoad([...weekByDay.values()].flat()));
  /** "3 classes (6 h 40 min)": how many, and how long in class. */
  function classesLabel(load: { count: number; minutes: number }) {
    const count = `${load.count} ${load.count === 1 ? "class" : "classes"}`;
    return load.minutes ? `${count} (${formatMinutes(load.minutes)})` : count;
  }
  const todaySummary = $derived(
    `${classesLabel(todayLoad)} · ${dueCount} ${dueCount === 1 ? "deadline" : "deadlines"}`,
  );
  const weekSummary = $derived(
    [
      `${formatDay(weekDays[0], { day: "numeric", month: "short" })} – ${formatDay(weekDays[6], { day: "numeric", month: "short" })}`,
      weekLoad.count ? classesLabel(weekLoad) : "",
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
  const record = $derived(academicRecord(ws.demo, ws.progress, ws.history));
  const ipsTrend = $derived(ipsSummary(record.points));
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
      <SyncNotices
        services={[
          "classroom",
          "mia",
          "progress",
          "history",
          "week",
          "attendance",
        ]}
      />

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
          <FreeTime events={todayItems} />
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
      {#if weekByDay.size}
        <section class="block week" aria-labelledby="week-title">
          <header class="block-head">
            <h2 id="week-title">This week</h2>
            <span class="count num">{weekSummary}</span>
          </header>
          <Timeline
            compact
            days={weekDays}
            byDay={weekByDay}
            today={ws.today}
            now={ws.now}
            onselect={(event) => ws.openEvent(event)}
            onday={openDay}
          />
        </section>
      {/if}
    </div>

    <section class="ahead block" aria-labelledby="ahead-title">
      <header class="block-head">
        <h2 id="ahead-title">Coming up</h2>
        <a class="more" href="/schedule"
          >Schedule <Icon name="arrow-right" size={12} /></a
        >
      </header>
      {#if aheadDays.length}
        <div class="ahead-days">
          {#each aheadDays as { day, items }, index (day)}
            <div class="ahead-day enter" style:--i={index}>
              <h3>
                {formatDay(day, { weekday: "long" })}
                <span class="count"
                  >{day === tomorrow
                    ? "Tomorrow"
                    : formatDay(day, { day: "numeric", month: "short" })}</span
                >
              </h3>
              <Departures
                dense
                events={items}
                now={ws.now}
                label={`Classes and deadlines on ${formatDay(day, longDate)}`}
                onselect={(event) => ws.openEvent(event)}
              />
            </div>
          {/each}
        </div>
      {:else if !loadingSchedule}
        <p class="quiet-line">Nothing scheduled in the next six days.</p>
      {/if}
    </section>

    <aside class="rail" aria-label="Deadlines, attendance and record">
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
        {/if}
      </section>

      <Announcements />

      <AttendanceWatch />

      <section class="block" aria-labelledby="record-title">
        <header class="block-head">
          <h2 id="record-title">Record</h2>
          <a class="more" href="/record"
            >Details <Icon name="arrow-right" size={12} /></a
          >
        </header>
        {#if ws.progressLoading}
          <div class="skeleton-rows" role="status" aria-label="Loading record">
            <span class="skeleton" style="width: 40%; height: 1.5rem"></span>
            <span class="skeleton" style="width: 90%; height: 0.5rem"></span>
          </div>
        {:else}
          <dl class="figures">
            <div>
              <dt>IPK</dt>
              <dd class="num">
                {#if record.ipk != null}<CountUp
                    value={record.ipk}
                    decimals={2}
                  />{:else}—{/if}<span class="of"
                  >/ {ipkMaximum.toFixed(2)}</span
                >
              </dd>
            </div>
            <div>
              <dt>SKS earned</dt>
              <dd class="num">
                {#if record.earned != null}<CountUp
                    value={record.earned}
                  />{:else}—{/if}<span class="of">/ {creditTarget}</span>
              </dd>
            </div>
          </dl>
          {#if record.earned != null}
            {@const thisSemester = ws.demo ? 21 : currentSks(ws.courses)}
            <Meter
              value={record.earned}
              pending={thisSemester}
              max={creditTarget}
              label="SKS toward graduation"
              valueText={`${record.earned} SKS earned and ${thisSemester} this semester, of ${creditTarget}`}
            />
          {/if}
        {/if}
        {#if record.points.length > 1}
          <div class="ips">
            <div class="ips-head">
              <span class="ips-label">IPS by semester</span>
              {#if ipsTrend?.change != null && ipsTrend.previous}
                <GradeChange
                  change={ipsTrend.change}
                  from={ipsTrend.previous.term}
                />
              {/if}
            </div>
            <IpsChart points={record.points} height={92} compact />
          </div>
        {/if}
      </section>
    </aside>
  </div>
</div>

<style>
  /*
    The page follows the width it actually has (sidebar open or collapsed):
    one column, then board + rail with "Coming up" under the board, then
    three columns on large screens so nothing sits empty.
  */
  .today-frame {
    container-type: inline-size;
  }
  .today {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "primary" "ahead" "rail";
    align-items: start;
    gap: var(--space-6) var(--space-8);
    max-width: 128rem;
    padding: var(--space-5) var(--page-gutter) 0;
  }
  .primary {
    grid-area: primary;
  }
  .ahead {
    grid-area: ahead;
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
  /* The week's shape only earns its space in the three-column layout. */
  .week {
    display: none;
  }
  .ahead-days {
    display: grid;
    gap: var(--space-4);
  }
  .ahead-day h3 {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
    margin: 0 0 var(--space-1);
    padding: 0 var(--space-3);
    font-size: var(--text-xs);
    font-weight: 600;
  }
  @container (min-width: 40rem) and (max-width: 61.99rem) {
    .today .rail {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-8);
    }
    .today .rail .block + .block {
      padding-top: 0;
      border-top: 0;
    }
  }
  @container (min-width: 62rem) {
    .today {
      grid-template-columns: minmax(0, 1fr) 19rem;
      grid-template-areas: "primary rail" "ahead rail";
    }
    .rail {
      position: sticky;
      top: calc(var(--header-height) + var(--space-5));
    }
  }
  @container (min-width: 98rem) {
    .today {
      grid-template-columns: minmax(0, 1fr) minmax(19rem, 23rem) 20rem;
      grid-template-areas: "primary ahead rail";
    }
    .ahead {
      padding-inline-start: var(--space-6);
      border-inline-start: 1px solid var(--line);
    }
    .week {
      display: grid;
    }
  }
  .rail .block + .block {
    padding-top: var(--space-5);
    border-top: 1px solid var(--line);
  }
  .sep {
    color: var(--fg-faint);
  }
  .day-panel {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-4) var(--space-4) var(--space-5);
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
  .past-link {
    padding: var(--space-1) var(--space-2);
  }
  .quiet-line {
    display: flex;
    align-items: center;
    gap: var(--space-1-5);
    margin: 0;
    padding: var(--space-2);
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .skeleton-rows {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-3);
  }
  .skeleton-row {
    display: flex;
    gap: var(--space-4);
  }
  .figures {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
    margin: 0;
  }
  .figures dt {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .figures dd {
    margin: 0;
    font-size: var(--text-xl);
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .of {
    margin-inline-start: 0.25em;
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 400;
    letter-spacing: 0;
  }
  .ips {
    --chart-ring: var(--bg);
    display: grid;
    gap: var(--space-1);
    margin-top: var(--space-2);
  }
  .ips-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .ips-label {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  @media (max-width: 47.99rem) {
    .today {
      padding-top: var(--space-3);
    }
    .day-panel {
      padding: var(--space-3);
    }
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
