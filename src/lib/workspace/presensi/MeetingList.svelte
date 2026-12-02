<script lang="ts">
  import { formatDay, type Meeting } from "../data";

  /**
   * Every planned meeting of a class: what was recorded for the student,
   * and which meetings are still to come.
   */
  let {
    meetings,
    today,
    planned,
  }: { meetings: Meeting[]; today: string; planned?: number } = $props();

  const labels: Record<string, { text: string; tone: string }> = {
    H: { text: "Present", tone: "present" },
    I: { text: "Excused", tone: "excused" },
    S: { text: "Sick", tone: "sick" },
    A: { text: "Absent", tone: "absent" },
  };
  const recorded = $derived(meetings.filter((m) => m.jenis_hadir).length);
  let showAll = $state(false);
  const visible = $derived(
    showAll
      ? meetings
      : meetings.filter(
          (m, index) =>
            m.jenis_hadir !== "H" || index >= Math.max(0, recorded - 3),
        ),
  );
</script>

<div class="list">
  <h3>
    Meetings <span class="num"
      >{recorded} recorded{planned ? ` of ${planned} planned` : ""}</span
    >
  </h3>
  <ol>
    {#each visible as meeting, index (meeting.pertemuan_ke ?? index)}
      {@const status = meeting.jenis_hadir
        ? labels[meeting.jenis_hadir]
        : undefined}
      {@const upcoming =
        !meeting.jenis_hadir && (!meeting.tanggal || meeting.tanggal >= today)}
      <li class={status?.tone ?? (upcoming ? "upcoming" : "unrecorded")}>
        <span class="no num">{meeting.pertemuan_ke ?? "–"}</span>
        <span class="when num"
          >{meeting.tanggal
            ? formatDay(meeting.tanggal, { day: "numeric", month: "short" })
            : ""}</span
        >
        <span class="topic"
          >{meeting.topik_kuliah_en || meeting.topik_kuliah || ""}</span
        >
        <span class="status"
          >{status?.text ?? (upcoming ? "Upcoming" : "Not recorded")}</span
        >
      </li>
    {/each}
  </ol>
  {#if visible.length < meetings.length}
    <button type="button" class="more" onclick={() => (showAll = true)}
      >Show all {meetings.length} meetings</button
    >
  {/if}
</div>

<style>
  .list {
    display: grid;
    gap: var(--space-1-5);
  }
  h3 {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  ol {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 1.5rem 3.5rem minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--space-2);
    padding: var(--space-1) 0;
    border-top: 1px solid var(--line);
    font-size: var(--text-sm);
  }
  li:first-child {
    border-top: 0;
  }
  .no,
  .when {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .topic {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .status {
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .present .status {
    color: var(--success);
  }
  .excused .status,
  .upcoming .status,
  .unrecorded .status {
    color: var(--fg-muted);
  }
  .sick .status {
    color: var(--warning);
  }
  .absent .status {
    color: var(--danger);
    font-weight: 600;
  }
  /* Upcoming meetings step back in ink, not opacity, so they keep AA contrast. */
  .upcoming {
    color: var(--fg-muted);
  }
  .more {
    justify-self: start;
    padding: 0;
    border: 0;
    background: none;
    color: var(--fg-muted);
    font: inherit;
    font-size: var(--text-xs);
    text-decoration: underline;
    cursor: pointer;
  }
</style>
