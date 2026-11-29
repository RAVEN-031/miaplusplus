<script lang="ts">
  let { compact = false }: { compact?: boolean } = $props();
</script>

<span class="brand" class:compact>
  <img src="/favicon.png" width="32" height="32" alt="" />
  <span class="brand-name">MIA<span class="plus">++</span></span>
</span>

<style>
  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    white-space: nowrap;
    color: inherit;
  }
  img {
    width: 2rem;
    height: 2rem;
    border-radius: 0.5rem;
  }
  .brand-name {
    font: 700 1.25rem/1 var(--font-display);
    font-variation-settings: "opsz" 32;
    letter-spacing: -0.03em;
  }
  .plus {
    color: var(--primary);
    margin-left: 0.04em;
  }
  @media (min-width: 48rem) and (max-width: 79.99rem) {
    .compact .brand-name {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
</style>
