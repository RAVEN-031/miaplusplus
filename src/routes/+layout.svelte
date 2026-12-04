<script lang="ts">
  import "$lib/styles/app.css";
  import { Tooltip } from "bits-ui";
  import { onMount } from "svelte";
  import { Toaster } from "svelte-sonner";
  import { theme } from "$lib/styles/theme.svelte";
  import { locale } from "$lib/i18n/locale.svelte";
  import UpdateDialog from "$lib/updates/UpdateDialog.svelte";
  import { updates } from "$lib/updates/updates.svelte";

  let { children } = $props();
  onMount(() => theme.mount());
  onMount(() => updates.mount());
  $effect(() => locale.apply());
</script>

<Tooltip.Provider delayDuration={350} skipDelayDuration={200}>
  {@render children()}
  <UpdateDialog />
</Tooltip.Provider>

<Toaster
  theme={theme.resolved}
  position="bottom-right"
  closeButton
  toastOptions={{ duration: 5000 }}
/>
