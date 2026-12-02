<script lang="ts">
  import { lineStyle } from "$lib/components/course/courses.svelte";
  import { addDays, formatDay, mondayOf, type AgendaEvent } from "../data";
  import { courseOf } from "../format";

  /**
   * Three weeks of deadlines on a calendar, one mark per deadline in its
   * course colour, so crowded days stand out while there is time to plan.
   */
  let {
    deadlines,
    today,
    selectedId,
    onselect,
  }: {
    deadlines: AgendaEvent[];
    today: string;
    selectedId?: string;
    onselect: (event: AgendaEvent) => void;
  } = $props();

  const start = $derived(mondayOf(today));
  const days = $derived(
    Array.from({ length: 21 }, (_, index) => addDays(start, index)),
  );
  const byDay = $derived.by(() => {
    const map = new Map<string, AgendaEvent[]>();
    for (const event of deadlines) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  });
  const busiest = $derived(
    Math.max(0, ...days.map((day) => byDay.get(day)?.length ?? 0)),
  );
</script>

<section class="workload" aria-labelledby="workload-title">
  <header>
    <h3 id="workload-title">Next three weeks</h3>
    {#if busiest > 1}<span class="note">Up to {busiest} due on one day</span
      >{/if}
  </header>
  <div class="grid" role="grid" aria-labelledby="workload-title">
    <div class="row head" role="row">
      {#each days.slice(0, 7) as day (day)}
        <span role="columnheader">{formatDay(day, { weekday: "narrow" })}</span>
      {/each}
    </div>
    {#each [0, 1, 2] as week (week)}
      <div class="row" role="row">
        {#each days.slice(week * 7, week * 7 + 7) as day (day)}
          {@const items = byDay.get(day) ?? []}
          <div
            class="cell"
            class:today={day === today}
            class:past={day < today}
            class:busy={items.length > 1}
            role="gridcell"
            aria-label={`${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}: ${items.length} due`}
          >
            <span class="date num">{formatDay(day, { day: "numeric" })}</span>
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
    min-height: 3rem;
    padding: var(--space-1) var(--space-1-5) 0;
    border-radius: var(--radius-sm);
    background: var(--surface-2);
  }
  .cell.busy {
    background: var(--hover);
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
