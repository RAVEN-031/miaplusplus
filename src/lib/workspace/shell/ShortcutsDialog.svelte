<script lang="ts">
  import Dialog from "$lib/components/ui/Dialog.svelte";
  import Kbd from "$lib/components/ui/Kbd.svelte";
  import { modKey } from "../keys";
  import { getWorkspace, sections } from "../workspace.svelte";

  const ws = getWorkspace();
  const groups = $derived([
    {
      title: "Anywhere",
      rows: [
        { label: "Open the command menu", keys: [modKey(), "K"] },
        { label: "Collapse or expand the sidebar", keys: ["["] },
        { label: "Show these shortcuts", keys: ["?"] },
        ...sections.map((section) => ({
          label: `Go to ${section.label}`,
          keys: ["G", section.key],
        })),
      ],
    },
    {
      title: "Schedule",
      rows: [
        { label: "Jump to today", keys: ["T"] },
        { label: "Previous or next period", keys: ["J", "K"] },
        { label: "Timeline view", keys: ["L"] },
        { label: "Week view", keys: ["W"] },
        { label: "Day view", keys: ["D"] },
        { label: "Month view", keys: ["M"] },
        { label: "Agenda view", keys: ["A"] },
      ],
    },
    {
      title: "Assignments",
      rows: [{ label: "Filter assignments", keys: ["/"] }],
    },
  ]);
</script>

<Dialog
  bind:open={ws.shortcutsOpen}
  title="Keyboard shortcuts"
  description="Shortcuts work when you are not typing in a field."
  width="32rem"
>
  <div class="groups">
    {#each groups as group (group.title)}
      <section>
        <h3>{group.title}</h3>
        <dl>
          {#each group.rows as row (row.label)}
            <div>
              <dt>{row.label}</dt>
              <dd><Kbd keys={row.keys} /></dd>
            </div>
          {/each}
        </dl>
      </section>
    {/each}
  </div>
</Dialog>

<style>
  .groups {
    display: grid;
    gap: var(--space-5);
  }
  h3 {
    margin: 0 0 var(--space-1);
    color: var(--fg-muted);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  dl {
    margin: 0;
  }
  dl > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 2rem;
    border-bottom: 1px solid var(--line);
    font-size: var(--text-sm);
  }
  dl > div:last-child {
    border-bottom: 0;
  }
  dd {
    margin: 0;
  }
</style>
