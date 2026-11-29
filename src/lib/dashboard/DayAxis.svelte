<script lang="ts">
  import { MapPin } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import {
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
    date,
    now,
    onselect,
    label,
  }: {
    events: AgendaEvent[];
    date: string;
    now: number;
    onselect?: (event: AgendaEvent) => void;
    label: string;
  } = $props();

  const dayEvents = $derived(events.filter((event) => event.date === date));
  const range = $derived(axisRange(dayEvents));
  const hours = $derived(
    Array.from(
      { length: (range.end - range.start) / 60 + 1 },
      (_, i) => range.start / 60 + i,
    ),
  );
  const classes = $derived(layoutLanes(dayEvents));
  const deadlines = $derived(
    dayEvents.filter((event) => event.kind === "deadline"),
  );
  const pinned = $derived.by(() => {
    let lastTop = -Infinity;
    return deadlines
      .filter((event) => {
        const at = minutesOf(event.time);
        return at >= range.start && at <= range.end;
      })
      .map((event) => {
        const hour = (minutesOf(event.time) - range.start) / 60;
        // Keep pins at nearby times from overlapping each other.
        const top = Math.max(hour, lastTop + 0.75);
        lastTop = top;
        return { event, top };
      });
  });
  const before = $derived(
    deadlines.filter((event) => minutesOf(event.time) < range.start),
  );
  const after = $derived(
    deadlines.filter((event) => minutesOf(event.time) > range.end),
  );
  const today = $derived(jakartaToday(new Date(now)));
  const nowMinutes = $derived(minutesOf(formatJakartaTime(new Date(now))));
  const nowVisible = $derived(
    date === today && nowMinutes >= range.start && nowMinutes <= range.end,
  );
  // Outside the drawn hours, the now marker rests on the nearest edge.
  const nowEdge = $derived(
    date !== today
      ? null
      : nowMinutes < range.start
        ? "before"
        : nowMinutes > range.end
          ? "after"
          : null,
  );
  const ended = (end: number) =>
    date < today || (date === today && end <= nowMinutes);
  const live = (start: number, end: number) =>
    date === today && start <= nowMinutes && nowMinutes < end;
  const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
</script>

<!-- Interactive on the dashboard; a static preview on the sign-in page. -->
{#snippet hit(event: AgendaEvent, className: string, body: Snippet)}
  {#if onselect}
    <button type="button" class={className} onclick={() => onselect(event)}
      >{@render body()}</button
    >
  {:else}
    <div class={className}>{@render body()}</div>
  {/if}
{/snippet}

{#snippet dueRow(event: AgendaEvent)}
  <li>
    {#snippet body()}
      <time class="num">{event.time}</time>
      <span class="due-title">{event.title}</span>
      <span class="due-course">{event.course}</span>
    {/snippet}
    {@render hit(event, "due-row", body)}
  </li>
{/snippet}

<section class="day-axis" aria-label={label}>
  {#if classes.length && before.length}
    <div class="outside">
      <h3>Due before {hourLabel(range.start / 60)}</h3>
      <ul>
        {#each before as event (event.id)}{@render dueRow(event)}{/each}
      </ul>
    </div>
  {/if}

  {#if !classes.length}
    <div class="empty-day">
      <p>
        No classes on {formatDay(date, { weekday: "long" })}{deadlines.length
          ? "."
          : ". Nothing is due either."}
      </p>
      {#if deadlines.length}
        <ul>
          {#each deadlines as event (event.id)}{@render dueRow(event)}{/each}
        </ul>
      {/if}
    </div>
  {:else}
    <div class="grid" style:--hours={(range.end - range.start) / 60}>
      <ol class="hours" aria-hidden="true">
        {#each hours as hour (hour)}
          <li
            style:--at={hour - range.start / 60}
            class:near={nowVisible && Math.abs(hour * 60 - nowMinutes) <= 25}
          >
            {hourLabel(hour)}
          </li>
        {/each}
      </ol>

      <ol class="classes" aria-label="Classes">
        {#each classes as item (item.event.id)}
          {@const event = item.event}
          <li
            style:--top={(item.start - range.start) / 60}
            style:--span={(item.end - item.start) / 60}
            style:--lane={item.lane}
            style:--lanes={item.lanes}
          >
            {#snippet body()}
              <span class="block-title">{event.title}</span>
              <span class="block-meta">
                <time class="num"
                  >{event.time}{#if event.endTime}–{event.endTime}{/if}</time
                >
                {#if event.location}
                  <span class="place"
                    ><MapPin
                      size={12}
                      aria-hidden="true"
                    />{event.location}</span
                  >
                {/if}
              </span>
            {/snippet}
            {@render hit(
              event,
              [
                "block",
                ended(item.end) && "ended",
                live(item.start, item.end) && "live",
                item.end - item.start < 60 && "short",
              ]
                .filter(Boolean)
                .join(" "),
              body,
            )}
          </li>
        {/each}
      </ol>

      {#if pinned.length}
        <ol class="pins" aria-label="Deadlines">
          {#each pinned as { event, top } (event.id)}
            <li style:--top={top}>
              {#snippet body()}
                <span class="pin-time"
                  >Due <time class="num">{event.time}</time></span
                >
                <span class="pin-title">{event.title}</span>
              {/snippet}
              {@render hit(
                event,
                ended(minutesOf(event.time)) ? "pin ended" : "pin",
                body,
              )}
            </li>
          {/each}
        </ol>
      {/if}

      {#if nowEdge}
        <div
          class="now edge"
          class:at-end={nowEdge === "after"}
          aria-hidden="true"
        >
          <span class="num">{formatJakartaTime(new Date(now))}</span>
          <em
            >{nowEdge === "after"
              ? "Classes are over for today"
              : "Before your first class"}</em
          >
        </div>
      {/if}
      {#if nowVisible || nowEdge === "after"}
        <div
          class="elapsed"
          style:transform={`scaleY(${nowVisible ? (nowMinutes - range.start) / (range.end - range.start) : 1})`}
          aria-hidden="true"
        ></div>
      {/if}
      {#if nowVisible}
        <div
          class="now"
          style:transform={`translateY(calc(var(--hour) * ${(nowMinutes - range.start) / 60}))`}
          aria-hidden="true"
        >
          <span class="num">{formatJakartaTime(new Date(now))}</span>
        </div>
      {/if}
    </div>
  {/if}

  {#if classes.length && after.length}
    <div class="outside">
      <h3>Due after {hourLabel(range.end / 60)}</h3>
      <ul>
        {#each after as event (event.id)}{@render dueRow(event)}{/each}
      </ul>
    </div>
  {/if}
</section>

<style>
  .day-axis {
    --hour: var(--axis-hour, 4rem);
    --gutter: 3.25rem;
    display: grid;
    gap: var(--space-4);
  }
  .grid {
    position: relative;
    display: grid;
    grid-template-columns: var(--gutter) minmax(0, 1fr) minmax(8.5rem, 34%);
    height: calc(var(--hour) * var(--hours));
    margin-block: 0.5rem;
  }
  .grid:not(:has(.pins)) {
    grid-template-columns: var(--gutter) minmax(0, 1fr);
  }
  ol,
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .hours {
    grid-column: 1 / -1;
    grid-row: 1;
    position: relative;
  }
  .hours li {
    position: absolute;
    inset-inline: 0;
    top: calc(var(--hour) * var(--at));
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: 0;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }
  .hours li.near {
    color: transparent;
  }
  .elapsed {
    grid-column: 2 / -1;
    grid-row: 1;
    height: 100%;
    margin-inline-start: var(--space-2);
    border-radius: var(--radius-control) var(--radius-control) 0 0;
    background: color-mix(in oklch, var(--muted), transparent 35%);
    transform-origin: top;
    transition: transform var(--dur-slow) var(--ease-out);
    pointer-events: none;
  }
  .hours li::after {
    content: "";
    flex: 1;
    border-top: 1px solid var(--border);
  }
  .classes,
  .pins {
    grid-row: 1;
    position: relative;
    z-index: 1;
    min-width: 0;
  }
  .classes {
    grid-column: 2;
    margin-inline-start: var(--space-2);
  }
  .pins {
    grid-column: 3;
    margin-inline-start: var(--space-2);
  }
  .classes > li {
    position: absolute;
    top: calc(var(--hour) * var(--top) + 1px);
    height: calc(var(--hour) * var(--span) - 3px);
    left: calc(100% / var(--lanes) * var(--lane));
    width: calc(100% / var(--lanes) - var(--space-1));
  }
  .block {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    width: 100%;
    height: 100%;
    overflow: hidden;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--class-edge);
    border-radius: var(--radius-control);
    background: var(--class-tint);
    color: var(--class-ink);
    text-align: start;
    font: inherit;
  }
  button.block:hover {
    background: color-mix(in oklch, var(--class-tint), var(--class-edge) 14%);
  }
  .block.live {
    border-width: 2px;
    padding: calc(var(--space-2) - 1px) calc(var(--space-3) - 1px);
    background: var(--surface);
    box-shadow: 0 2px 8px oklch(0.47 0.15 262 / 14%);
  }
  .block.ended {
    border-color: var(--control-border);
    background: var(--muted);
    color: var(--muted-foreground);
  }
  .block-title {
    font-weight: 700;
    font-size: var(--text-sm);
    line-height: 1.25;
    color: var(--foreground);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .block.ended .block-title {
    color: var(--muted-foreground);
  }
  .block-meta {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--space-3);
    row-gap: 0;
    font-size: var(--text-xs);
    font-weight: 600;
  }
  .place {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
  }
  .short {
    flex-direction: row;
    align-items: baseline;
    gap: var(--space-2);
    padding-block: var(--space-1);
  }
  .short .block-title {
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .pins > li {
    position: absolute;
    inset-inline: 0;
    top: calc(var(--hour) * var(--top) - 0.875rem);
  }
  .pin {
    display: grid;
    width: 100%;
    padding: var(--space-1) var(--space-2);
    border: 1px solid color-mix(in oklch, var(--deadline-ink), transparent 55%);
    border-radius: var(--radius-control);
    background: var(--deadline-tint);
    color: var(--deadline-ink);
    text-align: start;
    font: inherit;
    font-size: var(--text-xs);
  }
  button.pin:hover {
    border-color: var(--deadline-ink);
  }
  .pin.ended {
    opacity: 0.72;
  }
  .pin-time {
    font-weight: 700;
  }
  .pin-title {
    color: var(--foreground);
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .now {
    position: absolute;
    top: 0;
    left: calc(var(--gutter) - 0.25rem);
    right: 0;
    height: 0;
    border-top: 2px solid var(--signal);
    pointer-events: none;
    z-index: 2;
    transition: transform var(--dur-slow) var(--ease-out);
  }
  .now::before {
    content: "";
    position: absolute;
    left: -0.3rem;
    top: -0.4rem;
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
    background: var(--signal);
  }
  .now.edge {
    border-top-style: dashed;
  }
  .now.at-end {
    top: 100%;
  }
  .now em {
    position: absolute;
    right: 0;
    top: 0.35rem;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
    font-style: normal;
    font-weight: 600;
  }
  .now:not(.at-end) em {
    top: -1.5rem;
  }
  .now span {
    position: absolute;
    left: calc(-1 * var(--gutter) + 0.25rem);
    top: -0.65rem;
    padding: 0 0.25rem;
    border-radius: 0.25rem;
    background: var(--signal);
    color: var(--signal-ink);
    font-size: var(--text-xs);
    font-weight: 700;
    line-height: 1.3rem;
  }
  .empty-day {
    display: grid;
    gap: var(--space-3);
    margin-top: var(--space-4);
    padding: var(--space-6);
    border-radius: var(--radius-panel);
    background: var(--background);
  }
  .empty-day p {
    color: var(--muted-foreground);
  }
  .empty-day ul {
    display: grid;
    gap: var(--space-2);
    max-width: 32rem;
  }
  .outside h3 {
    margin-bottom: var(--space-2);
    font: 600 var(--text-sm) / 1.3 var(--font-body);
    letter-spacing: 0;
    color: var(--muted-foreground);
  }
  .outside ul {
    display: grid;
    gap: var(--space-1);
  }
  .due-row {
    display: grid;
    grid-template-columns: 3.25rem minmax(0, 1fr);
    column-gap: var(--space-2);
    width: 100%;
    padding: var(--space-2) var(--space-3);
    border: 1px solid transparent;
    border-radius: var(--radius-control);
    background: var(--deadline-tint);
    color: var(--foreground);
    text-align: start;
    font: inherit;
    font-size: var(--text-sm);
  }
  button.due-row:hover {
    border-color: var(--deadline-ink);
  }
  .due-row time {
    grid-row: span 2;
    color: var(--deadline-ink);
    font-weight: 700;
  }
  .due-title {
    font-weight: 600;
  }
  .due-course {
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  @media (max-width: 40rem) {
    .day-axis {
      --hour: var(--axis-hour, 3.5rem);
      --gutter: 2.75rem;
    }
    .grid {
      grid-template-columns: var(--gutter) minmax(0, 1fr) minmax(6.5rem, 38%);
    }
    .block {
      padding: var(--space-1) var(--space-2);
    }
  }
  @media (forced-colors: active) {
    .block,
    .pin,
    .due-row {
      border: 1px solid CanvasText;
    }
    .now,
    .now::before,
    .now span {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }
  }
</style>
