<script lang="ts">
  import { lineStyle } from "$lib/components/course/courses.svelte";
  import { addDays, formatDay, mondayOf, type AgendaEvent } from "../data";
  import { courseOf, formatMinutes } from "../format";
  import { byDate, dayLoad, repeatWeekly } from "./workload";

  /**
   * Six weeks of deadlines on a calendar, one mark per deadline in its
   * course colour, over a neutral shade for how heavy each day is (deadlines
   * plus time in class), so crunch weeks stand out while there is time.
   */
  let {
    deadlines,
    classes = [],
    today,
    selectedId,
    selectedDay,
    onselect,
    onday,
  }: {
    deadlines: AgendaEvent[];
    classes?: AgendaEvent[];
    today: string;
    selectedId?: string;
    selectedDay?: string;
    onselect: (event: AgendaEvent) => void;
    onday?: (day: string) => void;
  } = $props();

  const weeks = [0, 1, 2, 3, 4, 5];
  const start = $derived(mondayOf(today));
  const days = $derived(
    Array.from({ length: weeks.length * 7 }, (_, index) =>
      addDays(start, index),
    ),
  );
  const byDay = $derived(byDate(deadlines));
  const classDays = $derived(
    byDate(repeatWeekly(classes, today, weeks.length)),
  );
  const loads = $derived(
    new Map(
      days.map((day) => [
        day,
        dayLoad([...(byDay.get(day) ?? []), ...(classDays.get(day) ?? [])]),
      ]),
    ),
  );
  const busiest = $derived(
    Math.max(0, ...days.map((day) => byDay.get(day)?.length ?? 0)),
  );
  /** The week with the most deadlines, when it stands out. */
  const crunch = $derived.by(() => {
    let best = -1;
    let score = 0;
    for (const week of weeks) {
      const total = days
        .slice(week * 7, week * 7 + 7)
        .reduce((sum, day) => sum + (byDay.get(day)?.length ?? 0), 0);
      if (total > score) {
        score = total;
        best = week;
      }
    }
    return score >= 3 ? { week: best, deadlines: score } : null;
  });
  const describe = (day: string, due: number, minutes: number) =>
    `${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}: ${due} due${minutes ? `, ${formatMinutes(minutes)} of class` : ""}`;
</script>

<section class="workload" aria-labelledby="workload-title">
  <header>
    <h3 id="workload-title">Next six weeks</h3>
    {#if crunch}<span class="note"
        >Busiest: week of {formatDay(addDays(start, crunch.week * 7), {
          day: "numeric",
          month: "short",
        })}, <span class="num">{crunch.deadlines}</span> due</span
      >{:else if busiest > 1}<span class="note"
        >Up to <span class="num">{busiest}</span> due on one day</span
      >{/if}
  </header>
  <div class="grid" role="grid" aria-labelledby="workload-title">
    <div class="row head" role="row">
      {#each days.slice(0, 7) as day (day)}
        <span role="columnheader">{formatDay(day, { weekday: "narrow" })}</span>
      {/each}
    </div>
    {#each weeks as week (week)}
      <div class="row" role="row">
        {#each days.slice(week * 7, week * 7 + 7) as day (day)}
          {@const items = byDay.get(day) ?? []}
          {@const load = loads.get(day)}
          {@const summary = describe(
            day,
            items.length,
            load?.classMinutes ?? 0,
          )}
          <div
            class={["cell", `level-${load?.level ?? 0}`]}
            class:today={day === today}
            class:past={day < today}
            class:chosen={day === selectedDay}
            role="gridcell"
            aria-label={summary}
          >
            {#if onday}
              <button
                type="button"
                class="date num day-button"
                aria-pressed={day === selectedDay}
                aria-label={`Show only ${summary}`}
                onclick={() => onday(day)}
                >{formatDay(day, { day: "numeric" })}</button
              >
            {:else}
              <span class="date num">{formatDay(day, { day: "numeric" })}</span>
            {/if}
            <span class="marks">
              {#each items as item (item.id)}
                <button
                  type="button"
                  class="mark course-tone"
                  class:selected={item.id === selectedId}
                  style={lineStyle(courseOf(item))}
                  title={`${item.title}, due ${item.time}`}
                  aria-label={`${item.title}, due ${item.time}`}
                  onclick={() => onselect(item)}
                ></button>
              {/each}
            </span>
          </div>
        {/each}
      </div>
    {/each}
  </div>
</section>

<style>
  .workload {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5) var(--space-5);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
  }
  h3 {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .note {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .grid {
    display: grid;
    gap: 2px;
  }
  .row {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 2px;
  }
  .head span {
    padding: var(--space-1) 0;
    color: var(--fg-muted);
    font-size: var(--text-2xs);
    text-align: center;
  }
  .cell {
    display: grid;
    align-content: space-between;
    gap: var(--space-1);
    min-height: 2.5rem;
    padding: var(--space-1) var(--space-1-5) 0;
    border-radius: var(--radius-sm);
    background: var(--surface-2);
  }
  /* A single neutral ramp for load; colour stays with the course marks. */
  .cell.level-1 {
    background: var(--hover);
  }
  .cell.level-2 {
    background: var(--active);
  }
  .cell.level-3 {
    background: var(--line-strong);
  }
  .cell.chosen {
    box-shadow: inset 0 0 0 1.5px var(--fg);
  }
  .day-button {
    justify-self: start;
    padding: 0 0.125rem;
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    cursor: pointer;
  }
  .day-button:hover {
    color: var(--fg);
    text-decoration: underline;
  }
  .cell.today {
    box-shadow: inset 0 0 0 1.5px var(--accent);
  }
  .cell.past {
    opacity: 0.55;
  }
  .date {
    color: var(--fg-muted);
    font-size: var(--text-2xs);
  }
  .today .date {
    color: var(--accent-ink);
    font-weight: 600;
  }
  .marks {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding: 4px 3px;
  }
  .mark {
    width: 0.625rem;
    height: 0.625rem;
    padding: 0;
    border: 0;
    border-radius: 2px;
    background: var(--course-solid);
    rotate: 45deg;
    transition: scale var(--dur-1) var(--ease-out);
  }
  .mark:hover {
    scale: 1.25;
  }
  .mark.selected {
    box-shadow:
      0 0 0 1.5px var(--surface),
      0 0 0 3px var(--fg);
  }
  @media (forced-colors: active) {
    .mark {
      background: CanvasText;
    }
    .cell.today {
      outline: 2px solid Highlight;
    }
  }
</style>
