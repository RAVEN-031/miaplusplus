<script lang="ts">
  import IpsChart from "./IpsChart.svelte";
  import type { MiaProgress, StudyTerm } from "./data";

  let {
    demo,
    sample,
    progress,
    history,
    progressNote,
  }: {
    demo: boolean;
    sample: {
      ipk: number;
      earnedSks: number;
    };
    progress: MiaProgress | null;
    history?: StudyTerm[];
    progressNote: string;
  } = $props();

  const ipkMaximum = 4;
  const creditTarget = 144;
  const ipk = $derived.by(() => {
    const value = demo ? sample.ipk : progress?.ipk;
    return value != null && value >= 0 && value <= ipkMaximum ? value : null;
  });
  const points = $derived.by(() => {
    const grades = new Map<number, number>();
    if (demo) {
      [3.4, 3.55, 3.36, 3.82, 3.71, 3.91].forEach((ips, index) =>
        grades.set(index + 1, ips),
      );
    } else {
      for (const { semester_tempuh: term, ips } of history ?? []) {
        if (
          term != null &&
          Number.isInteger(term) &&
          term > 0 &&
          ips != null &&
          ips >= 0 &&
          ips <= ipkMaximum
        )
          grades.set(term, ips);
      }
    }
    return [...grades]
      .sort(([a], [b]) => a - b)
      .map(([term, ips]) => ({ label: `Semester ${term}`, ips }));
  });
  const earned = $derived(demo ? sample.earnedSks : progress?.sks_lulus);
  const earnedTowardTarget = $derived(
    earned != null && Number.isFinite(earned) && earned >= 0
      ? Math.min(earned, creditTarget)
      : null,
  );
</script>

<section class="record" id="record" aria-labelledby="record-heading">
  <h2 id="record-heading">Academic record</h2>
  <figure class="ipk">
    <figcaption>
      <span>IPK</span>
      <strong class="num">
        {#if ipk != null}
          {ipk.toFixed(2)} <span class="of">/ {ipkMaximum.toFixed(2)}</span>
        {:else}
          Not loaded
        {/if}
      </strong>
    </figcaption>
    <p class="chart-label">IPS by semester{demo ? " (sample)" : ""}</p>
    {#if points.length}
      <IpsChart {points} />
    {:else}
      <p class="note">
        {history
          ? "No semester grades available."
          : "Semester grades are unavailable."}
      </p>
    {/if}
  </figure>
  <dl>
    <div>
      <dt>SKS earned</dt>
      <dd>
        {#if earnedTowardTarget != null}
          <span class="num">{earned}</span>
          <span class="of">/ <span class="num">{creditTarget}</span></span>
        {:else}Not loaded{/if}
      </dd>
    </div>
  </dl>
  {#if earnedTowardTarget != null}
    <div
      class="credit-meter"
      role="meter"
      aria-label="SKS earned toward the credit target"
      aria-valuemin={0}
      aria-valuemax={creditTarget}
      aria-valuenow={earnedTowardTarget}
      aria-valuetext={`${earned} SKS earned, target ${creditTarget}`}
    >
      <span style:--ratio={earnedTowardTarget / creditTarget}></span>
    </div>
  {/if}
  {#if progressNote}<p class="note" role="status">{progressNote}</p>{/if}
</section>

<style>
  .record {
    display: grid;
    gap: var(--space-2);
  }
  dl {
    display: grid;
    margin: 0;
  }
  dl > div,
  figcaption {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--border);
  }
  dl > div:last-child {
    border-bottom: 0;
  }
  dt,
  figcaption > span {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
  dd {
    margin: 0;
    font-weight: 700;
    text-align: end;
  }
  .of {
    color: var(--muted-foreground);
    font-weight: 400;
    font-size: var(--text-sm);
  }
  .ipk {
    margin: 0;
    padding-bottom: var(--space-2);
    border-bottom: 1px solid var(--border);
  }
  figcaption {
    border: 0;
  }
  .chart-label {
    margin-block: var(--space-2);
    color: var(--muted-foreground);
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .ipk .note {
    margin-top: var(--space-1);
  }
  .credit-meter {
    overflow: hidden;
    height: 0.55rem;
    margin-top: calc(-1 * var(--space-2));
    border: 1px solid var(--border);
    border-radius: 1rem;
    background: var(--muted);
  }
  .credit-meter span {
    transform: scaleX(var(--ratio));
    transform-origin: left;
    transition: transform var(--dur-slow) var(--ease-out);
  }
  .credit-meter span {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--class-ink);
  }
  @media (forced-colors: active) {
    .credit-meter span {
      background: Highlight;
      forced-color-adjust: none;
    }
  }
  .note {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
</style>
