<script lang="ts">
  import { SvelteMap } from "svelte/reactivity";
  import Button from "$lib/components/ui/Button.svelte";
  import EmptyState from "$lib/components/ui/EmptyState.svelte";
  import Icon from "$lib/components/ui/Icon.svelte";
  import { sampleTranscript } from "../data";
  import { signedGrade } from "./record";
  import {
    average,
    bySemester,
    distribution,
    gradeLetters,
    gradedCourses,
    impact,
    retakeIpk,
  } from "./transcript";

  import { getWorkspace } from "../workspace.svelte";

  /**
   * Every course on the MIA transcript by semester, which grades moved the
   * IPK most, and what retaking a course would change.
   */
  const ws = getWorkspace();
  $effect(() => ws.ensureTranscript());

  const data = $derived(ws.demo ? sampleTranscript() : ws.transcript.data);
  const courses = $derived(gradedCourses(data?.transkrip ?? []));
  const semesters = $derived(bySemester(courses));
  const computed = $derived(average(courses));
  const letters = $derived(distribution(courses));
  const dragging = $derived(
    impact(courses)
      .filter((item) => item.change < 0)
      .slice(0, 3),
  );
  const loading = $derived(
    !ws.demo && !data && (ws.transcript.loading || !ws.miaState),
  );

  /** Retake candidates: grades below AB, lowest first. */
  const candidates = $derived(
    courses
      .filter((course) => course.points < 3.5)
      .sort((a, b) => a.points - b.points || b.sks - a.sks)
      .slice(0, 6),
  );
  const retakes = new SvelteMap<string, string>();
  const planned = $derived(retakes.size ? retakeIpk(courses, retakes) : null);

  let openSemester = $state<string>();
</script>

{#if loading}
  <div class="rows" role="status" aria-label="Loading transcript">
    {#each [1, 2, 3] as row (row)}<span class="skeleton" style="height: 1.25rem"
      ></span>{/each}
  </div>
{:else if !data}
  <EmptyState
    icon="graduation-cap"
    title="The transcript is unavailable"
    compact
  >
    {ws.transcript.error || "Connect MIA to load your transcript."}
    {#snippet action()}
      {#if ws.transcript.error}
        <Button
          size="sm"
          variant="secondary"
          icon="arrows-clockwise"
          onclick={() => ws.transcript.load()}>Try again</Button
        >
      {/if}
    {/snippet}
  </EmptyState>
{:else if !courses.length}
  <p class="note">MIA's transcript has no graded courses yet.</p>
{:else}
  <div class="top">
    <dl class="facts num">
      <div>
        <dt>Courses</dt>
        <dd>{courses.length}</dd>
      </div>
      <div>
        <dt>SKS graded</dt>
        <dd>{courses.reduce((sum, c) => sum + c.sks, 0)}</dd>
      </div>
      <div>
        <dt>IPK</dt>
        <dd>{(data.ipk ?? computed)?.toFixed(2) ?? "—"}</dd>
      </div>
    </dl>
    <ul class="letters" aria-label="Grades by letter">
      {#each letters as item (item.letter)}
        <li>
          <span class="plate">{item.letter}</span>
          <span class="num">{item.count}</span>
        </li>
      {/each}
    </ul>
  </div>

  <div class="split">
    {#if dragging.length}
      <section aria-labelledby="drag-title">
        <h3 id="drag-title">Pulled your IPK down most</h3>
        <ul class="list">
          {#each dragging as { course, change } (course.code + course.semesterId)}
            <li>
              <span class="plate">{course.letter}</span>
              <span class="name">{course.name}</span>
              <span class="num delta">{signedGrade(change)}</span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if candidates.length}
      <section aria-labelledby="retake-title">
        <h3 id="retake-title">If you retook</h3>
        <ul class="list">
          {#each candidates as course (course.code + course.semesterId)}
            <li>
              <span class="plate">{course.letter}</span>
              <span class="name">{course.name}</span>
              <label class="sr-only" for={`retake-${course.code}`}
                >New grade for {course.name}</label
              >
              <select
                id={`retake-${course.code}`}
                value={retakes.get(course.code) ?? ""}
                onchange={(event) => {
                  const value = event.currentTarget.value;
                  if (value) retakes.set(course.code, value);
                  else retakes.delete(course.code);
                }}
              >
                <option value="">Keep</option>
                {#each gradeLetters.slice(0, 4) as letter (letter)}
                  <option value={letter}>{letter}</option>
                {/each}
              </select>
            </li>
          {/each}
        </ul>
        <p class="answer" aria-live="polite">
          {#if planned != null && computed != null}
            Your IPK would be <strong class="num">{planned.toFixed(2)}</strong>
            <span class="num delta">({signedGrade(planned - computed)})</span>.
          {:else}
            Pick a new grade to see the IPK it would give.
          {/if}
        </p>
      </section>
    {/if}
  </div>

  <ul class="semesters">
    {#each semesters as group (group.id)}
      {@const open = openSemester === group.id}
      <li>
        <button
          type="button"
          class="semester"
          aria-expanded={open}
          onclick={() => (openSemester = open ? undefined : group.id)}
        >
          <span>{group.label}</span>
          <span class="num meta">{group.sks} SKS</span>
          <span class="num ips">IPS {group.ips?.toFixed(2) ?? "—"}</span>
          <Icon name="caret-down" size={14} class={open ? "flip" : ""} />
        </button>
        {#if open}
          <table>
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Course</th>
                <th scope="col" class="n">SKS</th>
                <th scope="col" class="n">Grade</th>
              </tr>
            </thead>
            <tbody>
              {#each group.courses as course (course.code)}
                <tr>
                  <td class="plate-cell">{course.code}</td>
                  <th scope="row">{course.name}</th>
                  <td class="n num">{course.sks}</td>
                  <td class="n"><span class="plate">{course.letter}</span></td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}
      </li>
    {/each}
  </ul>
  <p class="note">
    From MIA's transcript. IPK as MIA reports it; IPS here is worked out from
    the counted grade of each course.
  </p>
{/if}

<style>
  .rows {
    display: grid;
    gap: var(--space-2);
  }
  .note {
    margin: var(--space-3) 0 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3) var(--space-6);
    margin-bottom: var(--space-5);
  }
  .facts {
    display: flex;
    gap: var(--space-6);
    margin: 0;
  }
  .facts dt {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .facts dd {
    margin: 0;
    font-size: var(--text-lg);
    font-weight: 600;
  }
  .letters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .letters li {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-sm);
  }
  .plate {
    display: inline-block;
    min-width: 1.75rem;
    padding: 0 0.3125rem;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xs);
    font: 500 var(--text-xs) / 1.5 var(--font-mono);
    text-align: center;
  }
  .split {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    gap: var(--space-6);
    margin-bottom: var(--space-5);
  }
  h3 {
    margin: 0 0 var(--space-2);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .list {
    display: grid;
    gap: var(--space-1-5);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .list li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .delta {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  select {
    height: 1.75rem;
    padding: 0 var(--space-1-5);
    border: 1px solid var(--control-edge);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--fg);
    font: inherit;
    font-size: var(--text-xs);
  }
  select:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 1px;
  }
  .answer {
    margin: var(--space-3) 0 0;
    font-size: var(--text-sm);
  }
  .answer strong {
    font-weight: 600;
  }
  .semesters {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .semesters > li {
    border-top: 1px solid var(--line);
  }
  .semester {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto auto;
    align-items: center;
    gap: var(--space-4);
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
  .semester:hover {
    background: var(--hover);
  }
  .meta {
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .ips {
    font-weight: 600;
  }
  .semester :global(.flip) {
    rotate: 180deg;
  }
  table {
    width: 100%;
    margin: 0 0 var(--space-3);
    border-collapse: collapse;
    font-size: var(--text-xs);
  }
  th,
  td {
    padding: var(--space-1) var(--space-2);
    border-bottom: 1px solid var(--line);
    font-weight: 400;
    text-align: start;
  }
  thead th {
    color: var(--fg-muted);
    font-weight: 500;
  }
  .n {
    text-align: end;
  }
  .plate-cell {
    font: 500 var(--text-xs) / 1.5 var(--font-mono);
    white-space: nowrap;
  }
</style>
