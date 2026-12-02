<script lang="ts">
  /** The app icon and wordmark. The icon is the shipped app icon. */
  let { compact = false }: { compact?: boolean } = $props();
</script>

<span class="brand" class:compact>
  <img src="/favicon.png" width="22" height="22" alt="" />
  <span class="name" class:sr-only={compact}
    >MIA<span class="plus">++</span></span
  >
</span>

<style>
  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--fg);
    white-space: nowrap;
  }
  img {
    width: 1.375rem;
    height: 1.375rem;
    border-radius: 0.3125rem;
    box-shadow: 0 0 0 1px var(--line);
  }
  .name {
    font: 650 0.9375rem / 1 var(--font-sans);
    letter-spacing: -0.02em;
  }
  .plus {
    color: var(--fg-muted);
  }
</style>
