<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import { slide } from "svelte/transition";
  import Button from "$lib/components/ui/Button.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import {
    sampleClassroomGrades,
    sampleCourseGradeItems,
    type CourseGradeItems,
  } from "../data";
  import { DashboardSource } from "../source.svelte";
  import { getWorkspace } from "../workspace.svelte";

  /**
   * Course totals from Classroom's grade overview, with each course's graded
   * items on demand. Classroom grades are coursework scores, not MIA grades.
   */
  const ws = getWorkspace();
  $effect(() => ws.ensureClassroomGrades());

  const data = $derived(
    ws.demo ? sampleClassroomGrades : ws.classroomGrades.data,
  );
  const graded = $derived(data?.courses.filter((course) => course.grade) ?? []);
  const loading = $derived(
    !ws.demo && !data && (ws.classroomGrades.loading || !ws.classroomState),
  );
  let open = $state<number>();
  const details = new Map<number, DashboardSource<CourseGradeItems>>();
  function detail(courseId: number) {
    let source = details.get(courseId);
    if (!source) {
      source = new DashboardSource<CourseGradeItems>(
        "classroom_get_course_grades",
        "Classroom grades",
      );
      details.set(courseId, source);
    }
    return source;
  }
  function toggle(courseId: number) {
    open = open === courseId ? undefined : courseId;
    if (open != null && !ws.demo) {
      const source = detail(courseId);
      if (!source.data && !source.loading) void source.load({ courseId });
    }
  }
</script>

{#if loading}
  <div class="rows" role="status" aria-label="Loading Classroom grades">
    {#each [1, 2, 3] as row (row)}<span class="skeleton" style="height: 1.25rem"
      ></span>{/each}
  </div>
{:else if !data}
  <EmptyState
    icon="clipboard-text"
    title="Classroom grades are unavailable"
    compact
  >
    {ws.classroomGrades.error || "Connect Classroom to see coursework grades."}
    {#snippet action()}
      {#if ws.classroomGrades.error}
        <Button
          size="sm"
          variant="secondary"
          icon="arrows-clockwise"
          onclick={() => ws.classroomGrades.load()}>Try again</Button
        >
      {/if}
    {/snippet}
  </EmptyState>
{:else if !data.courses.length}
  <p class="note">Classroom lists no courses with grades.</p>
{:else}
  <p class="note">
    {graded.length} of {data.courses.length}
    {data.courses.length === 1 ? "course has" : "courses have"} a running total. These
    are Classroom coursework scores, not final MIA grades.
  </p>
  <ul>
    {#each data.courses as course (course.courseId)}
      {@const expanded = open === course.courseId}
      {@const source = expanded && !ws.demo ? detail(course.courseId) : null}
      {@const items = ws.demo
        ? sampleCourseGradeItems(course.courseId).items
        : source?.data?.items}
      <li>
        <button
          type="button"
          class="course"
          aria-expanded={expanded}
          onclick={() => toggle(course.courseId)}
        >
          <span class="name">{course.course}</span>
          <span class="grade num">{course.grade ?? "—"}</span>
          <Icon name="caret-down" size={14} class={expanded ? "flip" : ""} />
        </button>
        {#if expanded}
          <div
            class="items"
            transition:slide={{
              duration: prefersReducedMotion.current ? 0 : 200,
            }}
          >
            {#if source?.loading && !items}
              <span class="skeleton" style="height: 4rem"></span>
            {:else if source?.error && !items}
              <p class="note">{source.error}</p>
            {:else if items?.length}
              <table>
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col" class="n">Weight</th>
                    <th scope="col" class="n">Grade</th>
                    <th scope="col" class="n">Range</th>
                  </tr>
                </thead>
                <tbody>
                  {#each items as item, index (index)}
                    <tr class:group={item.group}>
                      <th scope="row">
                        {item.name}
                        {#if item.feedback}<span class="feedback"
                            >{item.feedback}</span
                          >{/if}
                      </th>
                      <td class="n num">{item.weight ?? ""}</td>
                      <td class="n num">{item.grade ?? "—"}</td>
                      <td class="n num">{item.range ?? ""}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            {:else}
              <p class="note">No graded items yet.</p>
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .rows {
    display: grid;
    gap: var(--space-2);
  }
  .note {
    margin: 0 0 var(--space-3);
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  .course {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    padding: var(--space-2) var(--space-1);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: var(--fg);
    font: inherit;
    font-size: var(--text-sm);
    text-align: start;
    cursor: pointer;
  }
  .course:hover {
    background: var(--hover);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .grade {
    font-weight: 600;
  }
  .course :global(.flip) {
    rotate: 180deg;
  }
  .items {
    padding: 0 var(--space-1) var(--space-3);
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--text-xs);
  }
  th,
  td {
    padding: var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--line);
    text-align: start;
    font-weight: 400;
  }
  thead th {
    color: var(--fg-muted);
    font-weight: 500;
  }
  .n {
    text-align: end;
    white-space: nowrap;
  }
  tr.group th,
  tr.group td {
    font-weight: 600;
  }
  .feedback {
    display: block;
    color: var(--fg-muted);
  }
</style>
