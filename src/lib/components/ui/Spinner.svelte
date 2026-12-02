<script lang="ts">
  import Icon from "./Icon.svelte";
  let { size = 16, label }: { size?: number; label?: string } = $props();
</script>

<span class="spinner" role={label ? "status" : undefined}>
  <Icon name="circle-notch" weight="bold" {size} class="spin" />
  {#if label}<span class="sr-only">{label}</span>{/if}
</span>

<style>
  .spinner {
    display: inline-flex;
    color: currentColor;
  }
</style>
