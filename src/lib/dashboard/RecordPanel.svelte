<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";
  import type { MiaProgress } from "./data";

  type Skem = {
    credits: number | null;
    ipk: number | null;
    complete: boolean | null;
  };
  let {
    demo,
    sample,
    progress,
    progressNote,
    skem,
    skemNote,
    skemUrl,
    onopen,
  }: {
    demo: boolean;
    sample: {
      ipk: string;
      earnedSks: number;
      takenSks: number;
      skemStatus: string;
      skemCredits: string;
      ipSkem: string;
    };
    progress: MiaProgress | null;
    progressNote: string;
    skem: Skem | null;
    skemNote: string;
    skemUrl: string;
    onopen: (event: MouseEvent, url: string) => void;
  } = $props();

  const ipk = $derived(demo ? sample.ipk : progress?.ipk?.toFixed(2));
  const earned = $derived(demo ? sample.earnedSks : progress?.sks_lulus);
  const taken = $derived(demo ? sample.takenSks : progress?.sks_tempuh);
  const skemCredits = $derived(
    demo ? sample.skemCredits : skem?.credits?.toString(),
  );
  const ipSkem = $derived(demo ? sample.ipSkem : skem?.ipk?.toFixed(2));
  const skemStatus = $derived(
    demo
      ? sample.skemStatus
      : skem?.complete === true
        ? "Complete"
        : skem?.complete === false
          ? "In progress"
          : undefined,
  );
</script>

<section class="record" id="record" aria-labelledby="record-heading">
  <h2 id="record-heading">Record</h2>
  <dl>
    <div>
      <dt>IPK</dt>
      <dd class="num">{ipk ?? "Not loaded"}</dd>
    </div>
    <div>
      <dt>SKS earned</dt>
      <dd>
        {#if earned != null}
          <span class="num">{earned}</span>
          {#if taken != null}<span class="of"
              >of <span class="num">{taken}</span> taken</span
            >{/if}
        {:else}Not loaded{/if}
      </dd>
    </div>
  </dl>
  {#if progressNote}<p class="note" role="status">{progressNote}</p>{/if}

  <div class="sub">
    <h3>SKEM</h3>
    <a
      href={skemUrl}
      target="_blank"
      rel="noopener noreferrer"
      onclick={(event) => onopen(event, skemUrl)}
      >Open Kemahasiswaan<ArrowUpRight size={14} aria-hidden="true" /></a
    >
  </div>
  <dl>
    <div>
      <dt>Credits</dt>
      <dd class="num">{skemCredits ?? "Not loaded"}</dd>
    </div>
    <div>
      <dt>IPK SKEM</dt>
      <dd class="num">{ipSkem ?? "Not loaded"}</dd>
    </div>
    <div>
      <dt>Status</dt>
      <dd>{skemStatus ?? "Not loaded"}</dd>
    </div>
  </dl>
  {#if skemNote}<p class="note" role="status">{skemNote}</p>{/if}
</section>

<style>
  .record {
    display: grid;
    gap: var(--space-3);
  }
  dl {
    display: grid;
    margin: 0;
  }
  dl > div {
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
  dt {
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
  .sub {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    flex-wrap: wrap;
    margin-top: var(--space-3);
  }
  h3 {
    font-size: var(--text-lg);
  }
  .sub a {
    display: inline-flex;
    align-items: center;
    gap: 0.125rem;
    min-height: 2.25rem;
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .note {
    color: var(--muted-foreground);
    font-size: var(--text-sm);
  }
</style>
