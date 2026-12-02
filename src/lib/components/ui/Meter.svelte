<script lang="ts">
  /**
   * A labelled quantity toward a target, e.g. SKS earned of 144, with an
   * optional lighter segment for what is in progress (this semester's SKS).
   */
  let {
    value,
    max,
    label,
    valueText,
    pending = 0,
  }: {
    value: number;
    max: number;
    label: string;
    valueText: string;
    pending?: number;
  } = $props();
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const ratio = $derived(max > 0 ? clamp(value / max) : 0);
  const extra = $derived(
    max > 0 ? clamp((value + Math.max(0, pending)) / max) - ratio : 0,
  );
</script>

<div
  class="meter"
  role="meter"
  aria-label={label}
  aria-valuemin={0}
  aria-valuemax={max}
  aria-valuenow={Math.min(value, max)}
  aria-valuetext={valueText}
>
  {#if extra > 0}<span
      class="pending"
      style:transform={`scaleX(${ratio + extra})`}
    ></span>{/if}
  <span class="done" style:transform={`scaleX(${ratio})`}></span>
</div>

<style>
  .meter {
    position: relative;
    height: 0.375rem;
    overflow: hidden;
    border-radius: var(--radius-pill);
    background: var(--hover);
  }
  span {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    transform-origin: left;
    transition: transform 600ms var(--ease-out);
  }
  .done {
    background: var(--fg);
  }
  .pending {
    background: var(--fg-faint);
  }
  @starting-style {
    span {
      transform: scaleX(0);
    }
  }
  @media (forced-colors: active) {
    .meter {
      border: 1px solid CanvasText;
    }
    .done {
      background: Highlight;
      forced-color-adjust: none;
    }
    .pending {
      background: GrayText;
      forced-color-adjust: none;
    }
  }
</style>
