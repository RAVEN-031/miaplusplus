<script lang="ts">
  import { onMount } from "svelte";
  import "$lib/styles/shadcn.css";
  import "$lib/styles/system.css";
  let { children } = $props();

  onMount(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      const root = document.documentElement;
      if (!root.dataset.previewTheme)
        root.dataset.theme = media.matches ? "dark" : "light";
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  });
</script>

{@render children()}
