<script lang="ts">
  import { Toast } from "$lib/ui";
  let { children } = $props();
</script>

{@render children()}
<Toast />
