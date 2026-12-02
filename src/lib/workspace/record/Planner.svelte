<script lang="ts">
  import Meter from "$lib/components/ui/Meter.svelte";
  import { settings } from "../settings.svelte";
  import { graduation, ipkMaximum, requiredIps } from "./record";

  /**
   * Where the student is heading: SKS toward graduation at their own pace,
   * and the IPS needed to finish with a chosen IPK.
   */
  let {
    ipk,
    earned,
    semesters,
  }: { ipk: number | null; earned: number | null; semesters: number } =
    $props();

  const plan = $derived(
    earned == null
      ? null
      : graduation(earned, settings.creditTarget, semesters),
  );
  let target = $state(3.5);
  const targetValid = $derived(
    Number.isFinite(target) && target > 0 && target <= ipkMaximum,
  );
  const need = $derived(
    ipk != null && earned != null && plan && targetValid
      ? requiredIps(ipk, earned, target, plan.remaining)
      : null,
  );
  const sksPerTerm = $derived(
    plan?.semestersLeft ? Math.ceil(plan.remaining / plan.semestersLeft) : null,
  );
</script>

{#if plan}
  <div class="plan">
    <div class="graduation">
      <h3>Toward graduation</h3>
      <p class="lead num">
        <strong>{plan.remaining}</strong> SKS to go
        <span class="of">of {plan.target}</span>
      </p>
      <Meter
        value={plan.earned}
        max={plan.target}
        label="SKS toward graduation"
        valueText={`${plan.earned} of ${plan.target} SKS`}
      />
      <dl class="facts num">
        <div>
          <dt>Your pace</dt>
          <dd>
            {plan.pace != null
              ? `${plan.pace} SKS a semester`
              : "Not enough history"}
          </dd>
        </div>
        <div>
          <dt>Projected finish</dt>
          <dd>
            {#if plan.remaining === 0}Requirement reached{:else if plan.finishSemester != null}Semester
              {plan.finishSemester}
              <span class="of"
                >({plan.semestersLeft}
                {plan.semestersLeft === 1 ? "semester" : "semesters"} left)</span
              >{:else}—{/if}
          </dd>
        </div>
      </dl>
      <label class="field">
        <span>Graduation requirement</span>
        <span class="input-row">
          <input
            type="number"
            inputmode="numeric"
            min="100"
            max="200"
            step="1"
            value={settings.creditTarget}
            onchange={(event) =>
              settings.update({
                creditTarget: Number(event.currentTarget.value),
              })}
          />
          <span class="unit">SKS</span>
        </span>
      </label>
    </div>

    <div class="target">
      <h3>IPK target</h3>
      <label class="field">
        <span>Finish with an IPK of</span>
        <input
          type="number"
          inputmode="decimal"
          min="0.01"
          max={ipkMaximum}
          step="0.01"
          bind:value={target}
          aria-invalid={!targetValid}
        />
      </label>
      <p class="answer" aria-live="polite">
        {#if !targetValid}
          Enter a target between 0.01 and {ipkMaximum.toFixed(2)}.
        {:else if ipk == null}
          Your IPK is unavailable, so the target cannot be worked out.
        {:else if !need}
          —
        {:else if need.kind === "reached"}
          You are already on track: any passing grades keep you at or above
          {target.toFixed(2)}.
        {:else if need.kind === "possible"}
          You need an average IPS of <strong class="num"
            >{need.ips.toFixed(2)}</strong
          >
          over your remaining <span class="num">{plan.remaining}</span>
          SKS{#if sksPerTerm}
            (about <span class="num">{sksPerTerm}</span> SKS a semester){/if}.
        {:else}
          {target.toFixed(2)} is out of reach with
          <span class="num">{plan.remaining}</span> SKS left. Straight 4.00s
          would finish at <strong class="num">{need.best.toFixed(2)}</strong>.
        {/if}
      </p>
      <p class="hint">
        Assumes the remaining SKS are taken for the first time. Retakes change
        the maths.
      </p>
    </div>
  </div>
{:else}
  <p class="hint">
    SKS figures are unavailable, so planning is not possible yet.
  </p>
{/if}

<style>
  .plan {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    gap: var(--space-6);
  }
  .graduation,
  .target {
    display: grid;
    align-content: start;
    gap: var(--space-3);
  }
  h3 {
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .lead {
    margin: 0;
    font-size: var(--text-sm);
  }
  .lead strong {
    font-size: var(--text-xl);
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .of,
  .unit {
    color: var(--fg-muted);
  }
  .facts {
    display: grid;
    gap: var(--space-1-5);
    margin: 0;
  }
  .facts div {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    font-size: var(--text-sm);
  }
  dt {
    color: var(--fg-muted);
  }
  dd {
    margin: 0;
    font-weight: 500;
    text-align: right;
  }
  .field {
    display: grid;
    gap: var(--space-1);
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  .input-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  input {
    width: 6rem;
    height: 2rem;
    padding: 0 var(--space-2);
    border: 1px solid var(--control-edge);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--fg);
    font: inherit;
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
  }
  input:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 1px;
  }
  input[aria-invalid="true"] {
    border-color: var(--danger);
  }
  .answer {
    margin: 0;
    font-size: var(--text-sm);
    line-height: 1.5;
  }
  .answer strong {
    font-weight: 600;
  }
  .hint {
    margin: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
</style>
