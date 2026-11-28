<script lang="ts">
  let { compact = false }: { compact?: boolean } = $props();
</script>

<span class="brand" class:compact>
  <img src="/favicon.png" width="36" height="36" alt="" />
  <span class="brand-name">MIA<span>++</span></span>
</span>

<style>
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.65rem;
    white-space: nowrap;
    color: inherit;
  }
  img {
    width: 2.25rem;
    height: 2.25rem;
  }
  .brand-name {
    font-size: 1.3rem;
    font-weight: 740;
    line-height: 1;
    letter-spacing: -0.055em;
  }
  .brand-name > span {
    font-size: 0.75em;
    vertical-align: top;
    letter-spacing: -0.07em;
    margin-left: 0.05em;
  }
  @media (min-width: 43rem) and (max-width: 69.99rem) {
    .compact .brand-name {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
</style>
