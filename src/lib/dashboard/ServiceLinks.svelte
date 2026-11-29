<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte";
  import { itsApps } from "./data";

  let {
    error,
    onopen,
  }: {
    error: string;
    onopen: (event: MouseEvent, url: string) => void;
  } = $props();
</script>

<section class="services" id="services" aria-labelledby="services-heading">
  <h2 id="services-heading">ITS services</h2>
  <ul>
    {#each itsApps as app (app.name)}
      <li>
        <a
          href={app.url}
          target="_blank"
          rel="noopener noreferrer"
          onclick={(event) => onopen(event, app.url)}
        >
          <strong>{app.name}</strong>
          <span>{app.detail}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </li>
    {/each}
  </ul>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</section>

<style>
  .services {
    display: grid;
    gap: var(--space-3);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li + li {
    border-top: 1px solid var(--border);
  }
  a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--space-3);
    padding: var(--space-2) var(--space-2);
    margin-inline: calc(-1 * var(--space-2));
    border-radius: var(--radius-control);
    color: var(--foreground);
    text-decoration: none;
  }
  a:hover {
    background: var(--muted);
  }
  a:hover strong {
    color: var(--primary);
  }
  strong {
    font-size: var(--text-sm);
  }
  span {
    grid-column: 1;
    color: var(--muted-foreground);
    font-size: var(--text-xs);
  }
  a :global(svg) {
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: center;
    color: var(--muted-foreground);
  }
  .error {
    color: var(--destructive);
    font-size: var(--text-sm);
  }
</style>
