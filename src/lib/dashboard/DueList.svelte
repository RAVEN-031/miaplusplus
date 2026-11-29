<script lang="ts">
  import { addDays, formatDay, type AgendaEvent } from "./data";

  let {
    overdue,
    upcoming,
    today,
    loaded,
    status,
    pastLabel,
    onselect,
  }: {
    overdue: AgendaEvent[];
    upcoming: AgendaEvent[];
    today: string;
    loaded: boolean;
    status: string;
    pastLabel: string;
    onselect: (event: AgendaEvent) => void;
  } = $props();

  const overdueLimit = 1;
  const upcomingLimit = 3;
  let expanded = $state(false);
  const hidden = $derived(
    Math.max(0, overdue.length - overdueLimit) +
      Math.max(0, upcoming.length - upcomingLimit),
  );

  function when(event: AgendaEvent) {
    if (event.date === today)
      return event.time >= "18:00" ? "Tonight" : "Today";
    if (event.date === addDays(today, 1)) return "Tomorrow";
    if (event.date === addDays(today, -1)) return "Yesterday";
    return formatDay(event.date, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }
</script>

{#snippet list(items: AgendaEvent[], late: boolean)}
  <ul>
    {#each items as item (item.id)}
      <li>
        <button type="button" class:late onclick={() => onselect(item)}>
          <span class="when">
            {when(item)}, <time class="num">{item.time}</time>
          </span>
          <span class="what">{item.title}</span>
          <span class="course">{item.course}</span>
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

<section class="due" id="due" aria-labelledby="due-heading">
  <div class="head">
    <h2 id="due-heading">Due soon</h2>
    {#if loaded}
      <p class="count">
        {upcoming.length === 0
          ? "Nothing this week"
          : `${upcoming.length} in the next 7 days`}
      </p>
    {/if}
  </div>

  {#if !loaded}
    <p class="quiet" role="status">{status}</p>
  {:else}
    {#if overdue.length}
      <h3 class="late-heading">Past due{pastLabel}</h3>
      {@render list(expanded ? overdue : overdue.slice(0, overdueLimit), true)}
    {/if}
    {#if upcoming.length}
      {#if overdue.length}<h3>Next 7 days</h3>{/if}
      {@render list(
        expanded ? upcoming : upcoming.slice(0, upcomingLimit),
        false,
      )}
    {:else}
      <p class="quiet">No assignments are due in the next 7 days.</p>
    {/if}
    {#if hidden}
      <button
        type="button"
        class="more"
        aria-expanded={expanded}
        onclick={() => (expanded = !expanded)}
        >{expanded ? "Show fewer" : `Show ${hidden} more`}</button
      >
    {/if}
  {/if}
</section>

<style>
  .due {
    display: grid;
    gap: var(--space-3);
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    flex-wrap: wrap;
  }
  .count,
  .quiet {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  h3 {
    margin-top: var(--space-2);
    font: 600 var(--text-sm) / 1.3 var(--font-body);
    letter-spacing: 0;
    color: var(--muted-foreground);
  }
  .late-heading {
    margin-top: 0;
    color: var(--destructive);
  }
  ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li button {
    display: grid;
    gap: 0.125rem;
    width: 100%;
    padding: var(--space-3);
    border: 1px solid color-mix(in oklch, var(--deadline-ink), transparent 60%);
    border-radius: var(--radius-control);
    background: var(--deadline-tint);
    color: var(--foreground);
    text-align: start;
  }
  li button:hover {
    border-color: var(--deadline-ink);
  }
  li button.late {
    border-color: color-mix(in oklch, var(--destructive), transparent 30%);
    background: color-mix(in srgb, var(--destructive), var(--surface) 92%);
  }
  li button.late:hover {
    border-color: var(--destructive);
  }
  .when {
    color: var(--deadline-ink);
    font-size: var(--text-xs);
    font-weight: 700;
  }
  .late .when {
    color: var(--destructive);
  }
  .what {
    font-weight: 600;
    font-size: var(--text-sm);
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .course {
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .more {
    justify-self: start;
    min-height: 2.5rem;
    padding: 0 var(--space-1);
    border: 0;
    background: none;
    color: var(--primary);
    font-size: var(--text-sm);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.2em;
  }
  @media (forced-colors: active) {
    li button {
      border: 1px solid CanvasText;
    }
  }
</style>
