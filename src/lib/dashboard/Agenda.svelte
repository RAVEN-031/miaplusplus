<script lang="ts">
  import { ChevronLeft, ChevronRight, MapPin } from "@lucide/svelte";
  import { MediaQuery } from "svelte/reactivity";
  import { Button, Tabs, TabPanel } from "$lib/ui";
  import DayAxis from "./DayAxis.svelte";
  import WeekGrid from "./WeekGrid.svelte";
  import { addDays, formatDay, mondayOf, type AgendaEvent } from "./data";

  let {
    events,
    today,
    now,
    firstDate,
    lastDate,
    selected = $bindable(),
    view = $bindable("today"),
    unavailable = false,
    onselect,
  }: {
    events: AgendaEvent[];
    today: string;
    now: number;
    firstDate?: string;
    lastDate?: string;
    selected: string;
    view?: string;
    unavailable?: boolean;
    onselect: (event: AgendaEvent) => void;
  } = $props();

  const wide = new MediaQuery("min-width: 64rem");
  const monday = $derived(mondayOf(selected));
  const start = $derived(view === "week" ? monday : selected);
  const step = $derived(view === "week" ? 7 : 1);
  const inRange = (date: string) =>
    (!firstDate || date >= firstDate) && (!lastDate || date <= lastDate);
  const previousAvailable = $derived(
    !firstDate || addDays(start, -1) >= firstDate,
  );
  const nextAvailable = $derived(!lastDate || addDays(start, step) <= lastDate);
  const week = $derived(
    Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      return {
        date,
        count: events.filter((event) => event.date === date).length,
        due: events.some(
          (event) => event.date === date && event.kind === "deadline",
        ),
      };
    }),
  );
  const heading = $derived(
    view === "week"
      ? `${formatDay(monday, { day: "numeric", month: "short" })} to ${formatDay(addDays(monday, 6), { day: "numeric", month: "short" })}`
      : selected === today
        ? "Today"
        : selected === addDays(today, 1)
          ? "Tomorrow"
          : selected === addDays(today, -1)
            ? "Yesterday"
            : formatDay(selected, { weekday: "long" }),
  );
  const subheading = $derived(
    view === "week"
      ? formatDay(monday, { year: "numeric" })
      : formatDay(selected, { weekday: "long", day: "numeric", month: "long" }),
  );
</script>

<section class="agenda" aria-labelledby="agenda-heading">
  <Tabs
    bind:value={view}
    label="Agenda view"
    items={[
      { value: "today", label: "Day" },
      { value: "week", label: "Week" },
    ]}
  >
    {#snippet leading()}
      <div class="title">
        <h2 id="agenda-heading" aria-live="polite">{heading}</h2>
        <p>
          {subheading}{#if view === "today"}, WIB{/if}
        </p>
      </div>
    {/snippet}
    <div class="controls">
      {#if view === "today"}
        <div class="strip" role="group" aria-label="Choose a day">
          {#each week as day (day.date)}
            <button
              type="button"
              aria-pressed={selected === day.date}
              aria-current={day.date === today ? "date" : undefined}
              aria-label={`${formatDay(day.date, { weekday: "long", day: "numeric", month: "long" })}, ${day.count} ${day.count === 1 ? "item" : "items"}${day.due ? ", includes a deadline" : ""}`}
              disabled={!inRange(day.date)}
              onclick={() => (selected = day.date)}
            >
              <span>{formatDay(day.date, { weekday: "narrow" })}</span>
              <strong class="num"
                >{formatDay(day.date, { day: "numeric" })}</strong
              >
              <i
                class:has={day.count > 0}
                class:due={day.due}
                aria-hidden="true"
              ></i>
            </button>
          {/each}
        </div>
      {/if}
      <div class="step">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Previous ${view === "week" ? "week" : "day"}`}
          disabled={!previousAvailable}
          onclick={() => (selected = addDays(selected, -step))}
          ><ChevronLeft size={18} aria-hidden="true" /></Button
        >
        <Button
          variant="secondary"
          size="sm"
          disabled={view === "week"
            ? monday === mondayOf(today)
            : selected === today}
          onclick={() => (selected = today)}
          >{view === "week" ? "This week" : "Today"}</Button
        >
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Next ${view === "week" ? "week" : "day"}`}
          disabled={!nextAvailable}
          onclick={() => (selected = addDays(selected, step))}
          ><ChevronRight size={18} aria-hidden="true" /></Button
        >
      </div>
    </div>

    <TabPanel value="today" class="pt-1">
      {#if view === "today"}
        {#if unavailable}
          <p class="note">
            Your classes and deadlines appear here once MIA and Classroom
            connect.
          </p>
        {:else if !inRange(selected)}
          <p class="note">
            This day is outside the range synced from Classroom.
          </p>
        {:else}
          <DayAxis
            {events}
            date={selected}
            {now}
            {onselect}
            label={`Schedule for ${subheading}`}
          />
        {/if}
      {/if}
    </TabPanel>
    <TabPanel value="week" class="pt-1">
      {#if view === "week"}
        {#if unavailable}
          <p class="note">
            Your classes and deadlines appear here once MIA and Classroom
            connect.
          </p>
        {:else if wide.current}
          <WeekGrid
            {events}
            start={monday}
            {now}
            {onselect}
            onday={(date) => {
              selected = date;
              view = "today";
            }}
          />
        {:else}
          <ol class="week-list">
            {#each week as day (day.date)}
              {@const dayEvents = events.filter(
                (event) => event.date === day.date,
              )}
              <li class:current={day.date === today}>
                <h3>
                  <span>{formatDay(day.date, { weekday: "short" })}</span>
                  <strong class="num"
                    >{formatDay(day.date, { day: "numeric" })}</strong
                  >
                </h3>
                {#if dayEvents.length}
                  <ul>
                    {#each dayEvents as event (event.id)}
                      <li>
                        <button
                          type="button"
                          class="row"
                          class:due={event.kind === "deadline"}
                          onclick={() => onselect(event)}
                        >
                          <time class="num"
                            >{event.kind === "deadline"
                              ? `Due ${event.time}`
                              : event.time}</time
                          >
                          <span class="row-title">{event.title}</span>
                          {#if event.kind === "class" && event.location}
                            <span class="row-meta"
                              ><MapPin
                                size={12}
                                aria-hidden="true"
                              />{event.location}</span
                            >
                          {:else}
                            <span class="row-meta">{event.course}</span>
                          {/if}
                        </button>
                      </li>
                    {/each}
                  </ul>
                {:else}
                  <p class="empty">
                    {inRange(day.date)
                      ? "Nothing scheduled"
                      : "Outside the synced range"}
                  </p>
                {/if}
              </li>
            {/each}
          </ol>
        {/if}
      {/if}
    </TabPanel>
  </Tabs>
</section>

<style>
  .agenda {
    min-width: 0;
  }
  .title {
    display: grid;
    gap: 0.125rem;
    margin-inline-end: auto;
  }
  h2 {
    font-size: var(--text-3xl);
    font-variation-settings: "opsz" 48;
  }
  .title p {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-top: var(--space-4);
    padding-bottom: var(--space-3);
    border-bottom: 1px solid var(--border);
  }
  .strip {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: var(--space-1);
    flex: 1 1 20rem;
    max-width: 26rem;
  }
  .strip button {
    position: relative;
    display: grid;
    min-height: 2.75rem;
    justify-items: center;
    gap: 0;
    padding: var(--space-1) 0 var(--space-2);
    border: 1px solid transparent;
    border-radius: var(--radius-control);
    background: none;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .strip strong {
    color: var(--foreground);
    font-size: var(--text-md);
    line-height: 1.3;
  }
  .strip button:hover:not(:disabled):not([aria-pressed="true"]) {
    background: var(--muted);
  }
  .strip button[aria-current="date"] strong {
    color: var(--primary);
  }
  .strip button[aria-pressed="true"] {
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .strip button[aria-pressed="true"] strong {
    color: var(--primary-foreground);
  }
  .strip button:disabled {
    opacity: 0.45;
  }
  .strip i {
    position: absolute;
    bottom: 0.25rem;
    width: 0.25rem;
    height: 0.25rem;
    border-radius: 50%;
  }
  .strip i.due {
    width: 0.375rem;
    height: 0.375rem;
    background: var(--signal) !important;
  }
  .strip i.has {
    background: currentColor;
  }
  .step {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin-inline-start: auto;
  }
  .note {
    margin-top: var(--space-6);
    padding: var(--space-6);
    border-radius: var(--radius-panel);
    background: var(--muted);
    color: var(--muted-foreground);
    text-align: center;
  }
  .week-list {
    margin: var(--space-2) 0 0;
    padding: 0;
    list-style: none;
  }
  .week-list > li {
    display: grid;
    grid-template-columns: 2.75rem minmax(0, 1fr);
    gap: var(--space-3);
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--border);
  }
  .week-list h3 {
    display: grid;
    align-content: start;
    font: 500 var(--text-xs) / 1.2 var(--font-body);
    letter-spacing: 0;
    color: var(--muted-foreground);
  }
  .week-list h3 strong {
    color: var(--foreground);
    font: 600 var(--text-xl) / 1.1 var(--font-display);
  }
  .week-list > li.current h3,
  .week-list > li.current h3 strong {
    color: var(--primary);
  }
  .week-list ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .row {
    display: grid;
    grid-template-columns: 4.25rem minmax(0, 1fr);
    column-gap: var(--space-2);
    width: 100%;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--class-edge);
    border-radius: var(--radius-control);
    background: var(--class-tint);
    color: var(--foreground);
    text-align: start;
    font-size: var(--text-sm);
  }
  .row time {
    grid-row: span 2;
    color: var(--class-ink);
    font-weight: 700;
  }
  .row.due {
    border-color: color-mix(in oklch, var(--deadline-ink), transparent 55%);
    background: var(--deadline-tint);
  }
  .row.due time {
    color: var(--deadline-ink);
  }
  .row-title {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .row-meta {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  .empty {
    align-self: center;
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  @media (max-width: 40rem) {
    h2 {
      font-size: var(--text-2xl);
    }
    .strip {
      max-width: none;
      flex-basis: 100%;
    }
    .step {
      margin-inline-start: 0;
    }
  }
</style>
