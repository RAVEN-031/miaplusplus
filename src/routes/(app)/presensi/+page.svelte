<script lang="ts">
  import { t } from "$lib/i18n/locale.svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { MediaQuery } from "svelte/reactivity";
  import { slide } from "svelte/transition";
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import Badge from "$lib/components/ui/Badge.svelte";
  import Button from "$lib/components/ui/Button.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { sampleAttendance } from "$lib/workspace/data";
  import AttendanceDetail from "$lib/workspace/presensi/AttendanceDetail.svelte";
  import {
    attendanceMinimum,
    attendedShare,
    riskLabels,
  } from "$lib/workspace/presensi/presensi";
  import { courseKey } from "$lib/components/course/courses.svelte";
  import { lecturerName } from "$lib/workspace/data";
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
</script>

<PageHeader title={t("Presensi")}>
  {#snippet context()}<span>{t("Attendance from MIA")}</span>{/snippet}
  {#snippet actions()}
    <a class="ext schedule-link" href="/schedule"
      ><Icon name="calendar-dots" size={14} /> {t("Timetable in Schedule")}</a
    >
    {#if ws.demo}
      <Badge icon="info">{t("Sample data")}</Badge>
    {:else}
      <a
        class="ext"
        href={historyUrl}
        target="_blank"
        rel="noopener noreferrer"
        onclick={(event) => ws.openExternal(event, historyUrl)}
        >{t("Full history in MIA")}
        <Icon name="arrow-square-out" size={14} /></a
      >
    {/if}
  {/snippet}
</PageHeader>

<div class="frame">
  <div class="content">
    <SyncNotices services={["attendance"]} />

    <div class="master" class:has-detail={wide.current && !!selectedCourse}>
      <section class="courses" aria-labelledby="courses-title">
        <div class="courses-head">
          <h2 id="courses-title" class="section-title">
            {t("Courses")}{#if courses}<span class="n num"
                >{courses.length}</span
              >{/if}
          </h2>
          <p class="rule">
            {t("Minimum")}
            {attendanceMinimum}{t(
              "% of planned meetings. Excused and sick count as attended.",
            )}
          </p>
        </div>
        {#if loading}
          <div
            class="skeletons"
            role="status"
            aria-label={t("Loading courses")}
          >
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
            title={t("Attendance is unavailable")}
            compact
            level={3}
          >
            {ws.miaState === "failed"
              ? t("Reconnect MIA to load your courses.")
              : t("MIA did not return your courses.")}
            {#snippet action()}
              {#if ws.miaState === "connected"}
                <Button
                  size="sm"
                  variant="secondary"
                  icon="arrows-clockwise"
                  loading={ws.attendance.loading}
                  onclick={() => ws.loadAttendance()}>{t("Try again")}</Button
                >
              {/if}
            {/snippet}
          </EmptyState>
        {:else if !courses.length}
          <EmptyState
            icon="user-check"
            title={t("No courses this semester")}
            compact
            level={3}
          >
            {t("MIA returned no classes for the current semester.")}
          </EmptyState>
        {:else}
          <ul>
            {#each courses as course, index (course.id_kelas)}
              {@const id = String(course.id_kelas)}
              {@const active = selectedId === id}
              {@const detail = ws.attendanceDetail(id)}
              {@const share = detail?.stats
                ? attendedShare(detail.stats)
                : undefined}
              {@const risk = risks.get(id)}
              {@const display = ws.attendanceName(course)}
              <li class="enter" style:--i={index}>
                <button
                  type="button"
                  class="course"
                  class:active
                  aria-expanded={wide.current ? undefined : active}
                  aria-current={wide.current && active ? "true" : undefined}
                  onclick={() => toggle(id)}
                >
                  <CourseTag name={course.nama_mk} />
                  <span class="names">
                    <span class="name">{display.title}</span>
                    <span class="sub"
                      ><span
                        >{[
                          display.code,
                          course.is_wajib_presensi === false
                            ? t("Attendance optional")
                            : undefined,
                        ]
                          .filter(Boolean)
                          .join(" · ")}</span
                      >{#if risk && risk.state !== "safe"}<Badge
                          tone={risk.state === "watch" ? "warning" : "danger"}
                          dot>{t(riskLabels[risk.state])}</Badge
                        >{/if}</span
                    >
                  </span>
                  {#if share?.rate != null}
                    <span class="pct num"
                      >{share.rate}%<span class="sr-only">
                        {t("attended")}</span
                      ></span
                    >
                  {/if}
                  <Icon
                    name={wide.current ? "caret-right" : "caret-down"}
                    size={14}
                    class="chev"
                  />
                </button>
                {#if !wide.current && active}
                  <div
                    class="inline-detail"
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
        {@const display = ws.attendanceName(selectedCourse)}
        <section class="pane" aria-labelledby="pane-title">
          <header class="pane-head">
            <CourseTag name={selectedCourse.nama_mk} />
            <div>
              <h2 id="pane-title">{display.title}</h2>
              <p>
                {display.code
                  ? `${display.code} · `
                  : ""}{selectedCourse.is_wajib_presensi === false
                  ? t("Attendance optional")
                  : t("Attendance required")}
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
  /* Phones reach Schedule from the tab bar; the title keeps the room. */
  @media (max-width: 40rem) {
    .schedule-link {
      display: none;
    }
  }
  .ext:hover {
    background: var(--hover);
    color: var(--fg);
  }
  /* Follows the width it has: with room, the courses become a column on
     the left with the selected course beside them. */
  .frame {
    container-type: inline-size;
  }
  .content {
    display: grid;
    gap: var(--space-4);
    max-width: 128rem;
    padding: var(--space-4) var(--page-gutter) 0;
  }
  .master {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--space-6) var(--space-5);
  }
  /* The heading block takes the first row; the list and the selected
     course both start on the second, so their tops always line up. */
  .master.has-detail {
    grid-template-columns: minmax(18rem, 0.9fr) minmax(0, 1.1fr);
    grid-template-rows: auto auto;
    row-gap: 0;
  }
  .master.has-detail .courses {
    display: grid;
    grid-row: 1 / span 2;
    grid-template-rows: subgrid;
    align-items: start;
  }
  .master.has-detail .pane {
    grid-row: 2;
    grid-column: 2;
  }
  @container (min-width: 72rem) {
    .master.has-detail {
      grid-template-columns: minmax(20rem, 27rem) minmax(0, 1fr);
      column-gap: var(--space-8);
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
  /* Long names wrap to a second line rather than lose their end: the
     name is how a student finds the course at risk. */
  .name {
    display: -webkit-box;
    overflow: hidden;
    font-size: var(--text-sm);
    font-weight: 500;
    line-height: 1.35;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  /* The risk badge rides beside the class, so the name keeps the row. */
  .sub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-0-5) var(--space-2);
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
  /* Not ".inline": Tailwind owns that name as a display utility. */
  .inline-detail {
    padding: var(--space-3) var(--space-3) var(--space-4);
  }
  .pane {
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
</style>
