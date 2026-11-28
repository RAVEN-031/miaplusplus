<script lang="ts">
  import { page } from "$app/state";
  import Brand from "$lib/ui/Brand.svelte";
  import { Button } from "$lib/ui";
</script>

<svelte:head><title>Page unavailable · MIA++</title></svelte:head>
<main>
  <Brand />
  <section>
    <small>{page.status}</small>
    <h1>
      {page.status === 404 ? "Page not found" : "This page is unavailable"}
    </h1>
    <Button href="/">Return to your workspace</Button>
  </section>
</main>

<style>
  main {
    padding: 2rem;
    max-width: 70rem;
    margin: auto;
  }
  section {
    display: grid;
    justify-items: start;
    gap: 1.25rem;
    margin-top: 18vh;
  }
  h1 {
    font: 400 clamp(2.5rem, 6vw, 5rem)/1.1 var(--display);
    letter-spacing: -0.04em;
  }
</style>
