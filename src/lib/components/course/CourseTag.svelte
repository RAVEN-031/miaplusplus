<script lang="ts">
  import { courseLine } from "./courses.svelte";

  /** The course's line bullet: its code on its colour. */
  let { name, size = "md" }: { name: string; size?: "sm" | "md" } = $props();
  const line = $derived(courseLine(name));
</script>

<span
  class={["tag course-tone", size]}
  style:--h={line.hue}
  style:--cc={line.chroma}
  title={name}
  aria-hidden="true">{line.code}</span
>

<style>
  .tag {
    display: inline-grid;
    place-items: center;
    flex: none;
    min-width: 2.25rem;
    height: 1.125rem;
    padding-inline: 0.25rem;
    border-radius: var(--radius-xs);
    background: var(--course-solid);
    color: var(--cs-on);
    font: 600 var(--text-3xs) / 1 var(--font-mono);
    letter-spacing: 0.02em;
  }
  .sm {
    min-width: 1.875rem;
    height: 1rem;
    font-size: var(--text-3xs);
  }
  @media (forced-colors: active) {
    .tag {
      border: 1px solid CanvasText;
      background: Canvas;
      color: CanvasText;
    }
  }
</style>
