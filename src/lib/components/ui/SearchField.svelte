<script lang="ts">
  import Icon from "./Icon.svelte";
  import Kbd from "./Kbd.svelte";

  let {
    value = $bindable(""),
    label,
    placeholder,
    shortcut,
    ref = $bindable(),
  }: {
    value?: string;
    label: string;
    placeholder?: string;
    shortcut?: string;
    ref?: HTMLInputElement;
  } = $props();
</script>

<label class="field">
  <span class="sr-only">{label}</span>
  <Icon name="magnifying-glass" size={14} />
  <input
    bind:this={ref}
    bind:value
    type="search"
    {placeholder}
    autocomplete="off"
    spellcheck="false"
    onkeydown={(event) => {
      if (event.key === "Escape" && value) {
        event.stopPropagation();
        value = "";
      }
    }}
  />
  {#if shortcut && !value}<Kbd keys={[shortcut]} />{/if}
</label>

<style>
  .field {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: 2rem;
    padding: 0 var(--space-2);
    border: 1px solid var(--control-edge);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--fg-muted);
    transition: border-color var(--dur-1) var(--ease-out);
  }
  /* The transparent outline turns solid in forced colours. */
  .field:focus-within {
    outline: 2px solid transparent;
    outline-offset: 2px;
    border-color: var(--ring);
    box-shadow: 0 0 0 3px color-mix(in oklch, var(--ring) 18%, transparent);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--fg);
    font: 400 var(--text-sm) / 1 var(--font-sans);
  }
  input::-webkit-search-cancel-button {
    display: none;
  }
  @media (pointer: coarse) {
    .field {
      height: 2.5rem;
    }
  }
</style>
