<script lang="ts">
  import {
    addDays,
    axisRange,
    formatDay,
    formatJakartaTime,
    jakartaToday,
    layoutLanes,
    minutesOf,
    type AgendaEvent,
  } from "./data";

  let {
    events,
    start,
    now,
    onselect,
    onday,
    compact = false,
  }: {
    events: AgendaEvent[];
    start: string;
    now: number;
    onselect: (event: AgendaEvent) => void;
    onday: (date: string) => void;
    compact?: boolean;
  } = $props();

  const days = $derived(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  const weekEvents = $derived(
    events.filter((event) => days.includes(event.date)),
  );
  const range = $derived(axisRange(weekEvents));
  const hours = $derived(
    Array.from(
      { length: (range.end - range.start) / 60 + 1 },
      (_, i) => range.start / 60 + i,
    ),
  );
  const today = $derived(jakartaToday(new Date(now)));
  const nowMinutes = $derived(minutesOf(formatJakartaTime(new Date(now))));
  const clampTop = (minutes: number) =>
    (Math.min(Math.max(minutes, range.start), range.end) - range.start) / 60;
</script>

<div class="week" class:compact style:--hours={(range.end - range.start) / 60}>
  <div class="corner" aria-hidden="true"></div>
  {#each days as day, index (day)}
    <button
      type="button"
      style:grid-column={index + 2}
      class="day-head"
      class:current={day === today}
      aria-label={`Open ${formatDay(day, { weekday: "long", day: "numeric", month: "long" })} in day view`}
      onclick={() => onday(day)}
    >
      <span>{formatDay(day, { weekday: "short" })}</span>
      <strong class="num">{formatDay(day, { day: "numeric" })}</strong>
    </button>
  {/each}

  <ol class="hours" aria-hidden="true">
    {#each hours as hour (hour)}
      <li style:--at={hour - range.start / 60}>
        {String(hour).padStart(2, "0")}:00
      </li>
    {/each}
  </ol>

  {#each days as day, index (day)}
    {@const dayEvents = weekEvents.filter((event) => event.date === day)}
    <section
      style:grid-column={index + 2}
      class="column"
      class:current={day === today}
      aria-label={formatDay(day, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })}
    >
      <ol>
        {#each layoutLanes(dayEvents) as item (item.event.id)}
          <li
            class="slot"
            style:--top={(item.start - range.start) / 60}
            style:--span={(item.end - item.start) / 60}
            style:--lane={item.lane}
            style:--lanes={item.lanes}
          >
            <button
              type="button"
              class="block"
              class:narrow={item.lanes > 1}
              class:ended={day < today ||
                (day === today && item.end <= nowMinutes)}
              onclick={() => onselect(item.event)}
            >
              <time class="num">{item.event.time}</time>
              <span>{item.event.title}</span>
            </button>
          </li>
        {/each}
        {#each dayEvents.filter((event) => event.kind === "deadline") as event (event.id)}
          <li class="due" style:--top={clampTop(minutesOf(event.time))}>
            <button type="button" onclick={() => onselect(event)}>
              <span class="sr-only">Due</span>
              <time class="num">{event.time}</time>
              <span>{event.title}</span>
            </button>
          </li>
        {/each}
      </ol>
      {#if day === today && nowMinutes >= range.start && nowMinutes <= range.end}
        <div
          class="now"
          style:transform={`translateY(calc(var(--hour) * ${(nowMinutes - range.start) / 60}))`}
          aria-hidden="true"
        ></div>
      {/if}
    </section>
  {/each}
</div>

<style>
  .week {
    --hour: 3.25rem;
    display: grid;
    grid-template-columns: 2.75rem repeat(7, minmax(0, 1fr));
    grid-template-rows: auto calc(var(--hour) * var(--hours));
    column-gap: 2px;
    margin-top: var(--space-2);
  }
  .week.compact {
    --hour: calc(var(--compact-grid-height, 20rem) / var(--hours));
    margin-bottom: 0.6rem;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .corner {
    grid-column: 1;
    grid-row: 1;
  }
  .day-head {
    grid-row: 1;
    display: grid;
    justify-items: center;
    gap: 0;
    padding: var(--space-1) 0 var(--space-2);
    border: 0;
    border-radius: var(--radius-control);
    background: none;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .day-head strong {
    color: var(--foreground);
    font-size: var(--text-lg);
    line-height: 1.2;
  }
  .day-head:hover {
    background: var(--muted);
  }
  .day-head.current,
  .day-head.current strong {
    color: var(--primary);
  }
  .hours {
    grid-column: 1 / -1;
    grid-row: 2;
    position: relative;
  }
  .hours li {
    position: absolute;
    inset-inline: 0;
    top: calc(var(--hour) * var(--at));
    display: flex;
    align-items: center;
    gap: 0.375rem;
    height: 0;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }
  .hours li::after {
    content: "";
    flex: 1;
    border-top: 1px solid var(--border);
  }
  .column {
    grid-row: 2;
    position: relative;
    min-width: 0;
    border-radius: var(--radius-control);
  }
  .column.current {
    background: color-mix(in oklch, var(--class-tint), transparent 50%);
  }
  .column > ol {
    position: absolute;
    inset: 0;
  }
  .slot {
    position: absolute;
    top: calc(var(--hour) * var(--top) + 1px);
    height: calc(var(--hour) * var(--span) - 2px);
    left: calc(100% / var(--lanes) * var(--lane));
    width: calc(100% / var(--lanes) - 2px);
  }
  .block {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
    padding: 0.25rem 0.375rem;
    border: 1px solid var(--class-edge);
    border-radius: 0.375rem;
    background: var(--class-tint);
    color: var(--foreground);
    text-align: start;
    font-size: var(--text-xs);
    line-height: 1.25;
  }
  .block time {
    color: var(--class-ink);
    font-weight: 700;
  }
  .block span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    overflow: hidden;
    font-weight: 600;
  }
  .block.narrow span {
    display: block;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .block:hover {
    background: color-mix(in oklch, var(--class-tint), var(--class-edge) 14%);
  }
  .block.ended {
    border-color: var(--border);
    background: var(--muted);
    color: var(--muted-foreground);
  }
  .block.ended time {
    color: var(--muted-foreground);
  }
  .due {
    position: absolute;
    inset-inline: 2px;
    top: calc(var(--hour) * var(--top) - 0.75rem);
    z-index: 1;
  }
  .due button {
    display: flex;
    gap: 0.25rem;
    width: 100%;
    padding: 0.125rem 0.375rem;
    border: 1px solid var(--deadline-ink);
    border-radius: 0.375rem;
    background: var(--deadline-tint);
    color: var(--foreground);
    font-size: var(--text-xs);
    line-height: 1.25rem;
    text-align: start;
    white-space: nowrap;
    overflow: hidden;
  }
  .due time {
    color: var(--deadline-ink);
    font-weight: 700;
  }
  .due span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .now {
    position: absolute;
    inset-inline: 0;
    top: 0;
    border-top: 2px solid var(--signal);
    z-index: 2;
    pointer-events: none;
    transition: transform var(--dur-slow) var(--ease-out);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (forced-colors: active) {
    .block,
    .due button {
      border: 1px solid CanvasText;
    }
    .now {
      border-color: Highlight;
    }
  }
</style>
