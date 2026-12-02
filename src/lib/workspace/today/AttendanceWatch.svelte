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
  const flagged = $derived(
    ws.attendanceRisks.filter((item) => item.risk.state !== "safe").length,
  );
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
    <p class="summary">
      {flagged
        ? `${flagged} ${flagged === 1 ? "course is" : "courses are"} close to the ${attendanceMinimum}% minimum.`
        : ws.incompleteAttendance
          ? `The available totals are above the ${attendanceMinimum}% minimum.`
          : `Every course is above the ${attendanceMinimum}% minimum.`}
    </p>
    <ul>
      {#each closest as { course, risk } (course.id_kelas)}
        <li class={risk.state}>
          <CourseTag name={course.nama_mk} size="sm" />
          <span class="name">{course.nama_mk}</span>
          <span class="left num">{allowanceText(risk)}</span>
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
    color: var(--fg-muted);
    font-size: var(--text-sm);
  }
  ul {
    display: grid;
    gap: var(--space-1-5);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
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
