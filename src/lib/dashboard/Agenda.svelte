<script lang="ts">
  import {
    CalendarCheck2,
    ChevronLeft,
    ChevronRight,
    MapPin,
  } from "@lucide/svelte";
  import { Badge, Button, Card, Tabs, TabPanel } from "$lib/ui";
  import { addDays, formatDay, mondayOf, type AgendaEvent } from "./data";

  let {
    events,
    today,
    firstDate,
    lastDate,
    selected = $bindable(),
    view = $bindable("today"),
    unavailable = false,
    onselect,
  }: {
    events: AgendaEvent[];
    today: string;
    firstDate?: string;
    lastDate?: string;
    selected: string;
    view?: string;
    unavailable?: boolean;
    onselect: (event: AgendaEvent) => void;
  } = $props();
  const start = $derived(view === "week" ? mondayOf(selected) : selected);
  const step = $derived(view === "week" ? 7 : 1);
  const previousAvailable = $derived(
    !firstDate || addDays(start, -1) >= firstDate,
  );
  const nextAvailable = $derived(!lastDate || addDays(start, step) <= lastDate);
  const days = $derived(
    Array.from({ length: view === "week" ? 7 : 1 }, (_, i) =>
      addDays(start, i),
    ),
  );
  const heading = $derived(
    view === "week"
      ? `${formatDay(start, { day: "numeric", month: "short" })} – ${formatDay(addDays(start, 6), { day: "numeric", month: "short", year: "numeric" })}`
      : formatDay(selected, {
          weekday: "long",
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
  );
</script>

<Card class="p-0">
  <div class="agenda-header">
    <Tabs
      bind:value={view}
      label="Agenda view"
      items={[
        { value: "today", label: "Day" },
        { value: "week", label: "Week" },
      ]}
    >
      {#snippet leading()}<div class="section-title">
          <h2>Agenda</h2>
          <span>WIB</span>
        </div>{/snippet}
      {#each ["today", "week"] as tab}
        <TabPanel value={tab} class="pt-2">
          {#if view === tab}
            <div class="navigation">
              <p aria-live="polite">{heading}</p>
              <div class="navigation-buttons">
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
            {#if unavailable}
              <p class="empty">
                Agenda events will appear as your ITS services connect.
              </p>
            {:else}
              <div class="days">
                {#each days as day (day)}
                  {@const dayEvents = events.filter(
                    (event) => event.date === day,
                  )}
                  <section
                    class="day"
                    class:single-day={view === "today"}
                    aria-label={formatDay(day, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  >
                    {#if view === "week"}<div
                        class="day-heading"
                        class:current={day === today}
                      >
                        <h3>
                          {formatDay(day, { weekday: "short" })}<span
                            >{formatDay(day, { day: "numeric" })}</span
                          >
                        </h3>
                        {#if day === today}<span class="today-label">Today</span
                          >{/if}
                      </div>{/if}
                    <div class="day-events">
                      {#each dayEvents as event (event.id)}
                        <button
                          class="event"
                          class:due={event.kind === "deadline"}
                          onclick={() => onselect(event)}
                        >
                          <span class="event-time"
                            >{event.time}{#if event.endTime}<span
                                >– {event.endTime}</span
                              >{/if}</span
                          >
                          <span class="event-body">
                            <span class="event-title">{event.title}</span>
                            <span class="event-meta"
                              >{#if event.kind === "class" && event.location}<MapPin
                                  size={12}
                                  aria-hidden="true"
                                />{event.location}{:else}{event.course}{/if}</span
                            >
                          </span>
                          <Badge tone={event.kind === "deadline" ? "info" : ""}
                            >{event.kind === "class" ? "Class" : "Due"}</Badge
                          >
                        </button>
                      {:else}<p class="empty">
                          {#if view === "today"}<CalendarCheck2
                              size={21}
                              strokeWidth={1.4}
                              aria-hidden="true"
                            />{/if}
                          {(firstDate && day < firstDate) ||
                          (lastDate && day > lastDate)
                            ? "Outside the synced range"
                            : "No scheduled events"}
                        </p>{/each}
                    </div>
                  </section>
                {/each}
              </div>
            {/if}
          {/if}
        </TabPanel>
      {/each}
    </Tabs>
  </div>
</Card>

<style>
  .agenda-header {
    padding: 1.1rem 1.15rem;
  }
  .section-title {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  h2 {
    font: 400 1.6rem/1.25 var(--display);
    letter-spacing: -0.035em;
  }
  .section-title > span {
    margin-left: auto;
    color: var(--muted-foreground);
    font: 0.72rem var(--font-code);
  }
  .navigation {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.4rem;
  }
  .navigation > p {
    font-weight: 600;
    font-size: 0.8125rem;
  }
  .navigation-buttons {
    display: flex;
    align-items: center;
    gap: 0.125rem;
  }
  .day {
    display: grid;
    grid-template-columns: 4.25rem minmax(0, 1fr);
    border-top: 1px solid var(--border);
    padding: 0.5rem 0;
    gap: 0.5rem;
  }
  .single-day {
    grid-template-columns: minmax(0, 1fr);
    padding-bottom: 0;
  }
  .day-heading {
    padding-top: 0.375rem;
    color: var(--muted-foreground);
  }
  h3 {
    display: flex;
    flex-direction: column;
    font-size: 0.75rem;
    font-weight: 500;
    gap: 0.125rem;
  }
  h3 > span {
    font-size: 1.25rem;
    font-weight: 600;
  }
  .current {
    color: var(--primary);
  }
  .today-label {
    font-size: 0.6875rem;
    font-weight: 600;
  }
  .day-events {
    min-width: 0;
    display: grid;
    gap: 0.375rem;
  }
  .event {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    text-align: left;
    border: 1px solid transparent;
    border-inline-start: 3px solid var(--primary);
    background: var(--accent-soft);
    padding: 0.65rem 0.7rem;
    border-radius: 0.6rem;
  }
  .event.due {
    border-inline-start-color: var(--deadline-ink);
    background: var(--deadline-surface);
  }
  .event:hover {
    border-color: var(--control-border);
  }
  .event-time {
    flex: 0 0 3.65rem;
    border-inline-end: 1px solid var(--border);
    font-size: 0.75rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }
  .event-time > span {
    display: block;
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    font-weight: 500;
  }
  .event-body {
    flex: 1;
    min-width: 0;
  }
  .event-title {
    display: block;
    font-size: 0.8125rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .event-meta {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    margin-top: 0.25rem;
    overflow-wrap: anywhere;
  }
  .empty {
    padding: 0.625rem 0.5rem;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
  }
  .single-day .empty {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    padding: 1.45rem 0.5rem;
    background: var(--background);
    border-radius: 0.6rem;
  }
  @media (max-width: 480px) {
    .agenda-header {
      padding: 1rem;
    }
    .day:not(.single-day) {
      grid-template-columns: 2.75rem minmax(0, 1fr);
      gap: 0.25rem;
    }
    .event {
      flex-wrap: wrap;
      gap: 0.375rem;
    }
    .event-time {
      flex-basis: 100%;
      display: flex;
      gap: 0.25rem;
      border-inline-end: 0;
    }
    .event-time > span {
      font-size: 0.75rem;
    }
  }
</style>
