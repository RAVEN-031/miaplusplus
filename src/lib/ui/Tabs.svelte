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
    border: 1px solid var(--border);
    border-radius: 0.6rem;
    padding: 0.15rem;
    gap: 0.15rem;
  }
  .tab-bar :global([role="tab"]) {
    height: auto;
    min-height: 1.9rem;
    padding: 0.25rem 0.7rem;
    border-radius: 0.42rem;
    font-size: 0.78rem;
    color: var(--muted-foreground);
  }
  .tab-bar :global([role="tab"][aria-selected="true"]) {
    background: var(--surface);
    color: var(--primary);
    box-shadow: 0 1px 3px rgb(22 45 28 / 12%);
  }
  @media (pointer: coarse) {
    .tab-bar :global([role="tab"]) {
      min-height: 2.75rem;
    }
  }
</style>
