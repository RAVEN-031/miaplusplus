<script lang="ts">
  import { untrack } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { Tween, prefersReducedMotion } from "svelte/motion";

  /**
   * A figure shown at its value straight away, which rolls only when a
   * refresh changes it. Assistive technology reads the final value only;
   * reduced motion shows every change at once.
   */
  let {
    value,
    decimals = 0,
  }: {
    value: number;
    decimals?: number;
  } = $props();

  const tween = new Tween(
    untrack(() => value),
    { duration: 700, easing: cubicOut },
  );

  $effect(() => {
    const target = value;
    // Untracked: the tween's own progress must not re-trigger this effect.
    untrack(() =>
      tween.set(target, { duration: prefersReducedMotion.current ? 0 : 700 }),
    );
  });

  const text = $derived(
    decimals
      ? tween.current.toFixed(decimals)
      : String(Math.round(tween.current)),
  );
</script>

<span class="num" aria-hidden="true">{text}</span><span class="sr-only"
  >{decimals ? value.toFixed(decimals) : value}</span
>
