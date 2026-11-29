<script lang="ts">
  import * as ShadcnTabs from "$lib/components/ui/tabs";
  import type { Snippet } from "svelte";
  let {
    value = $bindable(""),
    items,
    label = "Sections",
    leading,
    id,
    children,
  }: {
    value?: string;
    items: { value: string; label: string }[];
    label?: string;
    leading?: Snippet;
    id?: string;
    children?: Snippet;
  } = $props();
  const uid = $props.id();
  const groupId = $derived(id ?? uid);
  $effect(() => {
    if (items.length && !items.some((item) => item.value === value))
      value = items[0].value;
  });
</script>

<ShadcnTabs.Root bind:value id={groupId} loop class="gap-0">
  <div class="tab-bar">
    {@render leading?.()}
    <ShadcnTabs.List aria-label={label} class="mia-tabs-list">
      {#each items as item (item.value)}
        <ShadcnTabs.Trigger
          id={groupId + "-tab-" + item.value}
          value={item.value}>{item.label}</ShadcnTabs.Trigger
        >
      {/each}
    </ShadcnTabs.List>
  </div>
  {@render children?.()}
</ShadcnTabs.Root>

<style>
  .tab-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.7rem;
    flex-wrap: wrap;
  }
  .tab-bar :global(.mia-tabs-list) {
    max-width: 100%;
    min-height: 0;
    height: auto;
    background: var(--muted);
    border-radius: var(--radius-control);
    padding: 0.1875rem;
    gap: 0.125rem;
  }
  .tab-bar :global([role="tab"]) {
    height: auto;
    min-height: 2rem;
    padding: 0.25rem 0.875rem;
    border: 0;
    border-radius: 0.375rem;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--muted-foreground);
  }
  .tab-bar :global([role="tab"]:hover:not([aria-selected="true"])) {
    color: var(--foreground);
  }
  .tab-bar :global([role="tab"][aria-selected="true"]) {
    background: var(--surface);
    color: var(--foreground);
    box-shadow:
      0 0 0 1px var(--border),
      0 1px 2px oklch(0.25 0.03 262 / 8%);
  }
  @media (pointer: coarse) {
    .tab-bar :global([role="tab"]) {
      min-height: 2.75rem;
    }
  }
</style>
