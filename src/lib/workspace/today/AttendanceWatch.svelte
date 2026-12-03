<script lang="ts">
  import CourseTag from "$lib/components/course/CourseTag.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import {
    allowanceText,
    attendanceMinimum,
    byRisk,
  } from "../presensi/presensi";
  import { getWorkspace } from "../workspace.svelte";

  /** The required courses closest to the attendance minimum. */
  const ws = getWorkspace();
  $effect(() => ws.ensureAttendance());

  const closest = $derived(byRisk(ws.attendanceRisks).slice(0, 3));
  const below = $derived(
    ws.attendanceRisks.filter((item) => item.risk.state === "over").length,
  );
  const close = $derived(
    ws.attendanceRisks.filter(
      (item) => item.risk.state === "watch" || item.risk.state === "risk",
    ).length,
  );
  const courses = (n: number) =>
    `${n} ${n === 1 ? "course is" : "courses are"}`;

  /** Courses already below the minimum, then those close to it. */
  const summary = $derived.by(() => {
    if (below && close)
      return `${courses(below)} below the ${attendanceMinimum}% minimum and ${close} close to it.`;
    if (below)
      return `${courses(below)} below the ${attendanceMinimum}% minimum.`;
    if (close)
      return `${courses(close)} close to the ${attendanceMinimum}% minimum.`;
    return ws.incompleteAttendance
      ? `The available totals are above the ${attendanceMinimum}% minimum.`
      : `Every course is above the ${attendanceMinimum}% minimum.`;
  });
  const loading = $derived(
    !ws.demo &&
      !ws.attendance.data &&
      !ws.attendance.error &&
      ws.miaState !== "failed",
  );
</script>

<section class="block" aria-labelledby="attendance-title">
  <header class="block-head">
    <h2 id="attendance-title">Attendance</h2>
    <a class="more" href="/presensi"
      >Presensi <Icon name="arrow-right" size={12} /></a
    >
  </header>
  {#if loading}
    <div class="rows" role="status" aria-label="Loading attendance">
      {#each [76, 60, 68] as width (width)}
        <span class="skeleton" style="width: {width}%; height: 0.875rem"></span>
      {/each}
    </div>
  {:else if !closest.length}
    <p class="quiet">
      {ws.attendance.error || ws.miaState === "failed"
        ? "Attendance totals are unavailable."
        : ws.incompleteAttendance
          ? "Attendance totals are incomplete."
          : "No attendance recorded yet this semester."}
    </p>
  {:else}
    <p class="summary">{summary}</p>
    <ul>
      {#each closest as { course, risk } (course.id_kelas)}
        <li class={risk.state}>
          <CourseTag name={course.nama_mk} size="sm" />
          <span class="text">
            <span class="name">{course.nama_mk}</span>
            <span class="left num">{allowanceText(risk)}</span>
          </span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .rows {
    display: grid;
    gap: var(--space-2);
  }
  .quiet,
  .summary {
    margin: 0 0 var(--space-2);
    padding-inline: var(--row-inset);
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  ul {
    display: grid;
    gap: var(--space-2-5);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* The allowance sits under the name, so the name keeps the line. */
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: var(--space-2);
    padding-inline: var(--row-inset);
    font-size: var(--text-sm);
  }
  li :global(.tag) {
    margin-top: var(--space-0-5);
  }
  .text {
    display: grid;
    min-width: 0;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .left {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .watch .left {
    color: var(--warning);
  }
  .risk .left,
  .over .left {
    color: var(--danger);
    font-weight: 600;
  }
</style>
