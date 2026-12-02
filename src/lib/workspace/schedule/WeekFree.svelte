<script lang="ts">
  import { formatDay, type AgendaEvent } from "../data";
  import { formatMinutes } from "../format";
  import { campusSpan, clockOf, gapsBetweenClasses } from "./schedule";

  /** Per weekday: the gaps between classes, time on campus, or a free day. */
  let {
    days,
    byDay,
    today,
  }: { days: string[]; byDay: Map<string, AgendaEvent[]>; today: string } =
    $props();

  const rows = $derived(
    days
      .map((day) => {
        const classes = (byDay.get(day) ?? []).filter(
          (event) => event.kind === "class",
        );
        return {
          day,
          count: classes.length,
          gaps: gapsBetweenClasses(classes),
          span: campusSpan(classes),
        };
      })
      // Weekends only appear when something is on them.
      .filter((row, index) => index < 5 || row.count),
  );
  const freeDays = $derived(rows.filter((row) => !row.count));
  const longest = $derived(
    rows.reduce<(typeof rows)[number] | null>(
      (best, row) => (row.span > (best?.span ?? 0) ? row : best),
      null,
    ),
  );
</script>

{#if rows.some((row) => row.count)}
  <section class="free" aria-labelledby="free-title">
    <header>
      <h2 id="free-title">Free time</h2>
      <p class="num">
        {#if freeDays.length}{freeDays.length}
          {freeDays.length === 1 ? "day" : "days"} without classes{/if}{#if freeDays.length && longest}
          ·
        {/if}{#if longest}Longest day {formatDay(longest.day, {
            weekday: "long",
          })}, {formatMinutes(longest.span)} on campus{/if}
      </p>
    </header>
    <ul>
      {#each rows as row (row.day)}
        <li class:today={row.day === today}>
          <span class="day">{formatDay(row.day, { weekday: "short" })}</span>
          {#if !row.count}
            <span class="none">No classes</span>
          {:else if row.count === 1}
            <span class="none">One class</span>
          {:else if row.gaps.length}
            <span class="gaps num">
              {#each row.gaps as gap, index (gap.start)}
                {#if index}<span class="sep" aria-hidden="true">·</span>{/if}
                <span
                  >{clockOf(gap.start)}–{clockOf(gap.end)}
                  <span class="len">({formatMinutes(gap.minutes)})</span></span
                >
              {/each}
            </span>
          {:else}
            <span class="none">Back to back</span>
          {/if}
          {#if row.count}<span class="span num">{formatMinutes(row.span)}</span
            >{/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .free {
    display: grid;
    gap: var(--space-2);
    margin-top: var(--space-5);
    padding: var(--space-4) var(--space-5);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-1) var(--space-3);
  }
  h2 {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 600;
  }
  header p {
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  ul {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--space-2);
    padding: var(--space-1) 0;
    border-top: 1px solid var(--line);
    font-size: var(--text-sm);
  }
  li:first-child {
    border-top: 0;
  }
  .day {
    color: var(--fg-muted);
    font-weight: 500;
  }
  .today .day {
    color: var(--accent-ink);
    font-weight: 600;
  }
  .gaps {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-1-5);
  }
  .none,
  .len,
  .sep,
  .span {
    color: var(--fg-muted);
  }
  .span {
    font-size: var(--text-xs);
  }
</style>
