<script lang="ts">
  import type { AgendaEvent } from "../data";
  import { formatMinutes } from "../format";
  import {
    campusSpan,
    clockOf,
    gapsBetweenClasses,
  } from "../schedule/schedule";

  /** Free gaps between a day's classes and how long the day on campus runs. */
  let { events }: { events: AgendaEvent[] } = $props();

  const gaps = $derived(gapsBetweenClasses(events));
  const span = $derived(campusSpan(events));
  const classes = $derived(events.filter((event) => event.kind === "class"));
</script>

{#if classes.length > 1}
  <p class="free num">
    {#if gaps.length}
      <span class="label">Free</span>
      {#each gaps as gap, index (gap.start)}
        {#if index}<span class="sep" aria-hidden="true">·</span>{/if}
        <span
          ><time>{clockOf(gap.start)}</time>–<time>{clockOf(gap.end)}</time>
          <span class="len">({formatMinutes(gap.minutes)})</span></span
        >
      {/each}
    {:else}
      <span class="label">Back to back</span>
      <span>No gap of 30 minutes or more between classes.</span>
    {/if}
    <span class="sep" aria-hidden="true">·</span>
    <span class="len">{formatMinutes(span)} on campus</span>
  </p>
{/if}

<style>
  .free {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1) var(--space-1-5);
    margin: 0 0 var(--space-3);
    color: var(--fg);
    font-size: var(--text-sm);
  }
  .label {
    color: var(--fg-muted);
    font-weight: 500;
  }
  .len,
  .sep {
    color: var(--fg-muted);
  }
</style>
