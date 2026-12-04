<script lang="ts">
  import { t } from "$lib/i18n/locale.svelte";
  import { Dialog } from "bits-ui";
  import type { Snippet } from "svelte";
  import IconButton from "./IconButton.svelte";

  /**
   * A side sheet on desktop and a bottom sheet on phones: a peek at one item
   * without leaving the page underneath.
   */
  let {
    open = $bindable(false),
    title,
    width = "26rem",
    onclosed,
    header,
    children,
    footer,
  }: {
    open?: boolean;
    title: string;
    width?: string;
    onclosed?: () => void;
    header?: Snippet;
    children: Snippet;
    footer?: Snippet;
  } = $props();

  let content = $state<HTMLElement | null>(null);
  /** Focus the panel itself on open, so no control's tooltip pops up. */
  function focusPanel(event: Event) {
    event.preventDefault();
    content?.focus();
  }
</script>

<Dialog.Root bind:open onOpenChangeComplete={(next) => !next && onclosed?.()}>
  <Dialog.Portal>
    <Dialog.Overlay class="ui-scrim" />
    <Dialog.Content
      bind:ref={content}
      onOpenAutoFocus={focusPanel}
      class="ui-sheet"
      style="--sheet-width: {width}"
    >
      <div class="sheet-top">
        <div class="sheet-header">{@render header?.()}</div>
        <Dialog.Close>
          {#snippet child({ props })}
            <IconButton {...props} icon="x" label={t("Close")} keys={["Esc"]} />
          {/snippet}
        </Dialog.Close>
      </div>
      <Dialog.Title class="sheet-title">{title}</Dialog.Title>
      <div class="sheet-body">{@render children()}</div>
      {#if footer}<footer class="sheet-footer">{@render footer()}</footer>{/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  .sheet-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    min-height: 3rem;
    padding: var(--space-2) var(--space-2) 0 var(--space-5);
  }
  .sheet-header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    color: var(--fg-muted);
    font-size: var(--text-xs);
  }
  :global(.ui-sheet .sheet-title) {
    margin: 0;
    padding: var(--space-2) var(--space-5) 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  .sheet-body {
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--space-4) var(--space-5) var(--space-5);
  }
  .sheet-footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-5);
    border-top: 1px solid var(--line);
  }
</style>
