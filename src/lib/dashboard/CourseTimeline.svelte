<script lang="ts">
  import { ChevronLeft, ChevronRight } from "@lucide/svelte";
  import { Button } from "$lib/ui";
  import { addDays, formatDay, mondayOf, type AgendaEvent } from "./data";

  let {
    events,
    today,
    firstDate,
    lastDate,
    title,
    onselect,
  }: {
    events: AgendaEvent[];
    today: string;
    firstDate?: string;
    lastDate?: string;
    title: string;
    onselect: (event: AgendaEvent) => void;
  } = $props();

  let weekOverride = $state<string>();
  const start = $derived(weekOverride ?? mondayOf(today));
  const end = $derived(addDays(start, 6));
  const days = $derived(
    Array.from({ length: 7 }, (_, index) => addDays(start, index)),
  );
  const rows = $derived.by(() => {
    const courses = new Map<string, Map<string, AgendaEvent[]>>();
    for (const event of events) {
      if (event.date < start || event.date > end) continue;
      const name =
        event.kind === "class" ? event.title : event.course || "Assignments";
      const course = courses.get(name) ?? new Map<string, AgendaEvent[]>();
      const day = course.get(event.date) ?? [];
      day.push(event);
      course.set(event.date, day);
      courses.set(name, course);
    }
    return [...courses].sort(([a], [b]) => a.localeCompare(b));
  });
</script>

<section aria-labelledby="timeline-heading">
  <div class="top">
    <div>
      <h2 id="timeline-heading">{title}</h2>
      <p aria-live="polite">
        {formatDay(start, { day: "numeric", month: "short" })} – {formatDay(
          end,
          { day: "numeric", month: "short", year: "numeric" },
        )} · WIB
      </p>
    </div>
    <div class="controls" aria-label="Timeline week" role="group">
      <Button
        size="icon"
        variant="ghost"
        aria-label="Previous week"
        onclick={() => (weekOverride = addDays(start, -7))}
        disabled={!!firstDate && addDays(start, -1) < firstDate}
        ><ChevronLeft size={17} aria-hidden="true" /></Button
      >
      <Button
        variant="secondary"
        size="sm"
        onclick={() => (weekOverride = undefined)}>This week</Button
      >
      <Button
        size="icon"
        variant="ghost"
        aria-label="Next week"
        onclick={() => (weekOverride = addDays(start, 7))}
        disabled={!!lastDate && addDays(start, 7) > lastDate}
        ><ChevronRight size={17} aria-hidden="true" /></Button
      >
    </div>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (The scroll region needs keyboard access.) -->
  <div
    class="scroller"
    role="region"
    aria-label="Calendar, scroll sideways to view all days"
    tabindex="0"
  >
    <table>
      <thead>
        <tr
          ><th scope="col">Course</th>
          {#each days as day}
            <th
              scope="col"
              class:today={day === today}
              aria-current={day === today ? "date" : undefined}
            >
              <time datetime={day}
                >{formatDay(day, { weekday: "short", day: "numeric" })}</time
              >
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as [course, dates] (course)}
          <tr>
            <th scope="row">{course}</th>
            {#each days as day}
              <td class:today={day === today}>
                {#each dates.get(day) ?? [] as event (event.id)}
                  <button
                    class="event"
                    class:deadline={event.kind === "deadline"}
                    onclick={() => onselect(event)}
                    aria-label={`${event.title}, ${event.kind === "deadline" ? "due " : ""}${event.time} WIB`}
                  >
                    <span class="num"
                      >{event.kind === "deadline"
                        ? "Due "
                        : ""}{event.time}{event.endTime
                        ? `–${event.endTime}`
                        : ""}</span
                    >
                    <strong
                      >{event.kind === "class"
                        ? event.location || "Class"
                        : event.title}</strong
                    >
                  </button>
                {/each}
              </td>
            {/each}
          </tr>
        {:else}
          <tr
            ><td colspan="8" class="empty"
              >No items in this week’s synced data.</td
            ></tr
          >
        {/each}
      </tbody>
    </table>
  </div>
</section>

<style>
  .top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.65rem;
    flex-wrap: wrap;
  }
  .top p {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
    margin-top: 0.25rem;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
  .scroller {
    margin-top: 0.75rem;
    overflow: auto;
    max-width: 100%;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    scrollbar-color: var(--control-border) var(--surface);
    isolation: isolate;
  }
  table {
    width: 100%;
    min-width: 51rem;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
    font-size: var(--text-xs);
  }
  th,
  td {
    padding: 0.45rem;
    border-inline-end: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    text-align: start;
    vertical-align: top;
  }
  th:last-child,
  td:last-child {
    border-inline-end: 0;
  }
  tr:last-child td,
  tbody tr:last-child th {
    border-bottom: 0;
  }
  thead th {
    padding-block: 0.65rem;
    background: var(--background);
  }
  th:first-child {
    position: sticky;
    inset-inline-start: 0;
    z-index: 1;
    background: var(--surface);
    width: 8rem;
    overflow-wrap: anywhere;
  }
  .today {
    background: var(--muted);
  }
  .event {
    display: grid;
    gap: 0.15rem;
    width: 100%;
    padding: 0.4rem;
    border: 1px solid var(--border);
    border-radius: 0.3rem;
    background: var(--class-tint);
    color: var(--class-ink);
    text-align: start;
    overflow-wrap: anywhere;
  }
  .event + .event {
    margin-top: 0.3rem;
  }
  .event:hover {
    border-color: var(--control-border);
  }
  .event strong {
    font-size: 0.75rem;
    font-weight: 650;
  }
  .event span {
    font-size: 0.7rem;
  }
  .deadline {
    background: var(--deadline-tint);
    color: var(--deadline-ink);
  }
  .empty {
    color: var(--muted-foreground);
    padding: 0.9rem;
  }
  @media (max-width: 35rem) {
    th:first-child {
      width: 6.5rem;
    }
  }
</style>
