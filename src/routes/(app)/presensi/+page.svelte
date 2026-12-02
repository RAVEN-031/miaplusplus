<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import { MediaQuery } from "svelte/reactivity";
  import { slide } from "svelte/transition";
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import Badge from "$lib/components/ui/Badge.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { formatDay, mondayOf, sampleAttendance } from "$lib/workspace/data";
  import AttendanceDetail from "$lib/workspace/presensi/AttendanceDetail.svelte";
  import { riskLabels } from "$lib/workspace/presensi/presensi";
  import { courseKey } from "$lib/components/course/courses.svelte";
  import { lecturerName } from "$lib/workspace/data";
  import { settings } from "$lib/workspace/settings.svelte";
  import PageHeader from "$lib/workspace/shell/PageHeader.svelte";
  import SyncNotices from "$lib/workspace/shell/SyncNotices.svelte";
  import { getWorkspace } from "$lib/workspace/workspace.svelte";

  const ws = getWorkspace();
  const wide = new MediaQuery("(min-width: 64rem)");
  const historyUrl = "https://mia.its.ac.id/presensi/riwayat";

  $effect(() => ws.ensureAttendance());

  const courses = $derived(
    ws.demo ? sampleAttendance : ws.attendance.data?.courses,
  );
  let chosen = $state<string>();
  const selectedId = $derived(
    chosen ??
      (wide.current && courses?.length
        ? String(courses[0].id_kelas)
        : undefined),
  );
  const selectedCourse = $derived(
    courses?.find((course) => String(course.id_kelas) === selectedId),
  );
  const loading = $derived(
    !ws.demo &&
      !courses &&
      (ws.attendance.loading || ws.miaState === "checking" || !ws.miaState),
  );

  const risks = $derived(
    new Map(
      ws.attendanceRisks.map((item) => [
        String(item.course.id_kelas),
        item.risk,
      ]),
    ),
  );

  /** Lecturers by course name, from the MIA timetable. */
  const lecturers = $derived(
    new Map(
      (ws.courses ?? []).map((course) => [
        courseKey(course.nama_mk),
        (course.pengajar ?? []).map(lecturerName).filter(Boolean),
      ]),
    ),
  );

  function toggle(id: string) {
    chosen = !wide.current && selectedId === id ? "" : id;
  }

  /** This week's regular meetings, in day and time order. */
  const timetable = $derived.by(() => {
    const week = mondayOf(ws.today);
    return ws.classes
      .filter((event) => mondayOf(event.date) === week)
      .sort(
        (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
      );
  });
</script>

<PageHeader title="Presensi">
  {#snippet context()}<span>Attendance and timetable from MIA</span>{/snippet}
  {#snippet actions()}
    {#if ws.demo}
      <Badge icon="info">Sample data</Badge>
    {:else}
      <a
        class="ext"
        href={historyUrl}
        target="_blank"
        rel="noopener noreferrer"
        onclick={(event) => ws.openExternal(event, historyUrl)}
        >Full history in MIA <Icon name="arrow-square-out" size={14} /></a
      >
    {/if}
  {/snippet}
</PageHeader>

<div class="frame">
  <div class="content">
    <SyncNotices services={["attendance"]} />

    <div class="master" class:has-detail={wide.current && !!selectedCourse}>
      <section class="courses" aria-labelledby="courses-title">
        <h2 id="courses-title" class="section-title">
          Courses{#if courses}<span class="n num">{courses.length}</span>{/if}
        </h2>
        <div class="rule" role="group" aria-label="Attendance minimum">
          <label>
            Minimum
            <input
              type="number"
              inputmode="numeric"
              min="50"
              max="100"
              step="5"
              value={settings.attendanceMinimum}
              onchange={(event) =>
                settings.update({
                  attendanceMinimum: Number(event.currentTarget.value),
                })}
            />%
          </label>
          <label class="check">
            <input
              type="checkbox"
              checked={settings.countExcused}
              onchange={(event) =>
                settings.update({ countExcused: event.currentTarget.checked })}
            />
            Count excused and sick as attended
          </label>
        </div>
        {#if loading}
          <div class="skeletons" role="status" aria-label="Loading courses">
            {#each [72, 58, 66, 50] as width (width)}
              <div class="skeleton-row">
                <span class="skeleton" style="width: 2.25rem; height: 1.125rem"
                ></span>
                <span class="skeleton" style="width: {width}%; height: 1rem"
                ></span>
              </div>
            {/each}
          </div>
        {:else if !courses}
          <EmptyState
            icon="user-check"
            title="Attendance is unavailable"
            compact
          >
            {ws.miaState === "failed"
              ? "Reconnect MIA to load your courses."
              : "MIA did not return your courses. Try again from the notice above."}
          </EmptyState>
        {:else if !courses.length}
          <EmptyState
            icon="user-check"
            title="No courses this semester"
            compact
          >
            MIA returned no classes for the current semester.
          </EmptyState>
        {:else}
          <ul>
            {#each courses as course, index (course.id_kelas)}
              {@const id = String(course.id_kelas)}
              {@const active = selectedId === id}
              {@const detail = ws.attendanceDetail(id)}
              {@const total = detail?.stats
                ? (detail.stats.hadir ?? 0) +
                  (detail.stats.izin ?? 0) +
                  (detail.stats.sakit ?? 0) +
                  (detail.stats.alpa ?? 0)
                : 0}
              <li class="enter" style:--i={index}>
                <button
                  type="button"
                  class="course"
                  class:active
                  aria-expanded={wide.current ? undefined : active}
                  aria-pressed={wide.current ? active : undefined}
                  onclick={() => toggle(id)}
                >
                  <CourseTag name={course.nama_mk} />
                  <span class="names">
                    <span class="name">{course.nama_mk}</span>
                    <span class="sub"
                      >{course.nama_kelas
                        ? `Class ${course.nama_kelas}`
                        : "Class"}{course.is_wajib_presensi === false
                        ? " · Attendance optional"
                        : ""}</span
                    >
                  </span>
                  {#if detail?.stats && total}
                    {@const risk = risks.get(id)}
                    <span class="pct num">
                      {#if risk && risk.state !== "safe"}<Badge
                          tone={risk.state === "watch" ? "warning" : "danger"}
                          dot>{riskLabels[risk.state]}</Badge
                        >{/if}
                      {risk?.rate ??
                        Math.round(((detail.stats.hadir ?? 0) / total) * 100)}%
                    </span>
                  {/if}
                  <Icon
                    name={wide.current ? "caret-right" : "caret-down"}
                    size={14}
                    class="chev"
                  />
                </button>
                {#if !wide.current && active}
                  <div
                    class="inline"
                    transition:slide={{
                      duration: prefersReducedMotion.current ? 0 : 220,
                    }}
                  >
                    <AttendanceDetail {course} />
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      {#if wide.current && selectedCourse}
        <section class="pane" aria-labelledby="pane-title">
          <header class="pane-head">
            <CourseTag name={selectedCourse.nama_mk} />
            <div>
              <h2 id="pane-title">{selectedCourse.nama_mk}</h2>
              <p>
                {selectedCourse.nama_kelas
                  ? `Class ${selectedCourse.nama_kelas}`
                  : "Class"} · {selectedCourse.is_wajib_presensi === false
                  ? "Attendance optional"
                  : "Attendance required"}
              </p>
              {#if lecturers.get(courseKey(selectedCourse.nama_mk))?.length}
                <p class="lecturers">
                  {lecturers
                    .get(courseKey(selectedCourse.nama_mk))
                    ?.join(" · ")}
                </p>
              {/if}
            </div>
          </header>
          <div class="pane-body">
            <AttendanceDetail course={selectedCourse} />
          </div>
        </section>
      {/if}

      <section class="timetable" aria-labelledby="timetable-title">
        <h2 id="timetable-title" class="section-title">
          This week's timetable
        </h2>
        {#if timetable.length}
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">Time</th>
                  <th scope="col">Course</th>
                  <th scope="col">Room</th>
                </tr>
              </thead>
              <tbody>
                {#each timetable as event (event.id)}
                  <tr
                    class:today={event.date === ws.today}
                    class:mine={wide.current &&
                      event.title === selectedCourse?.nama_mk}
                  >
                    <td class="day"
                      >{formatDay(event.date, {
                        weekday: "short",
                        day: "numeric",
                      })}</td
                    >
                    <td class="num"
                      >{event.time}{event.endTime
                        ? `–${event.endTime}`
                        : ""}</td
                    >
                    <td>
                      <button
                        type="button"
                        class="cell-link"
                        onclick={() => ws.openEvent(event)}
                      >
                        <CourseTag name={event.title} size="sm" />
                        <span>{event.title}</span>
                      </button>
                    </td>
                    <td
                      >{#if event.location}<span class="plate"
                          >{event.location}</span
                        >{:else}—{/if}</td
                    >
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {:else}
          <p class="quiet">
            {ws.classesReady
              ? "No classes are timetabled this week."
              : "The timetable has not loaded."}
          </p>
        {/if}
      </section>
    </div>
  </div>
</div>

<style>
  .lecturers {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .rule {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    margin: 0 0 var(--space-3);
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .rule label {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1-5);
  }
  .rule input[type="number"] {
    width: 3.75rem;
    height: 1.75rem;
    padding: 0 var(--space-1-5);
    border: 1px solid var(--control-edge);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--fg);
    font: inherit;
    font-variant-numeric: tabular-nums;
  }
  .rule input:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 1px;
  }
  .pct {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }
  .ext {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: 0 var(--space-2);
    height: 1.75rem;
    border-radius: var(--radius-sm);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .ext:hover {
    background: var(--hover);
    color: var(--fg);
  }
  /* Follows the width it has: with room, the courses become a column on
     the left and the selected course sits above the week's timetable. */
  .frame {
    container-type: inline-size;
  }
  .content {
    display: grid;
    gap: var(--space-6);
    max-width: 128rem;
    padding: var(--space-4) var(--page-gutter) 0;
  }
  .master {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--space-6) var(--space-5);
  }
  .master.has-detail {
    grid-template-columns: minmax(18rem, 0.9fr) minmax(0, 1.1fr);
  }
  .master.has-detail .timetable {
    grid-column: 1 / -1;
  }
  @container (min-width: 72rem) {
    .master.has-detail {
      grid-template-columns: minmax(20rem, 27rem) minmax(0, 1fr);
      grid-template-rows: auto 1fr;
      column-gap: var(--space-8);
    }
    .master.has-detail .courses {
      grid-row: span 2;
    }
    .master.has-detail .timetable {
      grid-column: 2;
    }
  }
  .section-title {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    margin: 0 0 var(--space-2);
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .n {
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .courses ul,
  .skeletons {
    margin: 0;
    padding: var(--space-1);
    list-style: none;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .skeleton-row {
    display: flex;
    gap: var(--space-3);
    padding: var(--space-3);
  }
  .course {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 3.25rem;
    padding: var(--space-2) var(--space-3);
    border: 0;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--fg);
    text-align: start;
    transition: background-color var(--dur-1) var(--ease-out);
  }
  .course:hover {
    background: var(--hover);
  }
  .course.active {
    background: var(--active);
  }
  .names {
    display: grid;
    flex: 1;
    min-width: 0;
  }
  .name {
    overflow: hidden;
    font-size: var(--text-sm);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sub {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .pct {
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .course :global(.chev) {
    color: var(--fg-muted);
    transition: rotate var(--dur-2) var(--ease-out);
  }
  .course[aria-expanded="true"] :global(.chev) {
    rotate: 180deg;
  }
  .inline {
    padding: var(--space-3) var(--space-3) var(--space-4);
  }
  .pane {
    margin-top: calc(var(--text-sm) * 1.5 + var(--space-2));
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .pane-head {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-4) var(--space-5);
    border-bottom: 1px solid var(--line);
  }
  .pane-head :global(.tag) {
    margin-top: 0.1875rem;
  }
  .pane-head h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }
  .pane-head p {
    margin: var(--space-0-5) 0 0;
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  .pane-body {
    padding: var(--space-5);
  }
  .table-wrap {
    overflow-x: auto;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--text-sm);
  }
  th {
    padding: var(--space-2) var(--space-4);
    border-bottom: 1px solid var(--line);
    background: var(--surface-2);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
    text-align: start;
  }
  td {
    padding: var(--space-2) var(--space-4);
    white-space: nowrap;
  }
  tbody tr {
    transition: background-color var(--dur-1) var(--ease-out);
  }
  tbody tr + tr {
    border-top: 1px solid var(--line);
  }
  tbody tr:hover {
    background: var(--hover);
  }
  /* The selected course's meetings, so the pane and the week read together. */
  tbody tr.mine {
    background: var(--active);
  }
  tr.today .day {
    color: var(--accent-ink);
    font-weight: 600;
  }
  .cell-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    max-width: 100%;
    border: 0;
    background: transparent;
    color: var(--fg);
    text-align: start;
  }
  .cell-link:hover span {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  .cell-link span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .plate {
    padding: 0 0.3125rem;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xs);
    font: 500 var(--text-xs) / 1.5 var(--font-mono);
  }
  .quiet {
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
</style>
