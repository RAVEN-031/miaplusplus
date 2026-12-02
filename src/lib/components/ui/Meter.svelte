<script lang="ts">
  /** A labelled quantity toward a target, e.g. SKS earned of 144. */
  let {
    value,
    max,
    label,
    valueText,
  }: { value: number; max: number; label: string; valueText: string } =
    $props();
  const ratio = $derived(max > 0 ? Math.min(1, Math.max(0, value / max)) : 0);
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
  <span style:transform={`scaleX(${ratio})`}></span>
</div>

<style>
  .meter {
    height: 0.375rem;
    overflow: hidden;
    border-radius: 999px;
    background: var(--hover);
  }
  span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--fg);
    transform-origin: left;
    transition: transform 600ms var(--ease-out);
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
    span {
      background: Highlight;
      forced-color-adjust: none;
    }
  }
</style>
