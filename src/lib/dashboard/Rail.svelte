<script lang="ts">
  import { page } from "$app/state";
  import {
    ClipboardList,
    CalendarRange,
    GraduationCap,
    LayoutGrid,
    LogOut,
    PanelLeftClose,
    PanelLeftOpen,
  } from "@lucide/svelte";
  import { dashboardView } from "./views";
  import type { AuthSession } from "$lib/auth.svelte";
  import Brand from "$lib/ui/Brand.svelte";
  import Account from "./Account.svelte";

  let {
    auth,
    demo,
    ready,
    collapsed,
    ontoggle,
  }: {
    auth: AuthSession;
    demo: boolean;
    ready: boolean;
    collapsed: boolean;
    ontoggle: () => void;
  } = $props();
  const sections = [
    { id: "dashboard", label: "Dashboard", short: "Home", icon: LayoutGrid },
    {
      id: "presensi",
      label: "Presensi",
      short: "Presensi",
      icon: CalendarRange,
    },
    {
      id: "assignments",
      label: "Assignments",
      short: "Tasks",
      icon: ClipboardList,
    },
    { id: "skem", label: "SKEM", short: "SKEM", icon: GraduationCap },
  ];
  const current = $derived(dashboardView(page.url.hash));
</script>

<header class="rail" class:collapsed>
  <div class="rail-header">
    <a class="home" href="#dashboard" aria-label="MIA++, Dashboard"
      ><Brand compact={collapsed} /></a
    >
    <button
      type="button"
      class="rail-toggle"
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      aria-expanded={!collapsed}
      onclick={ontoggle}
    >
      {#if collapsed}<PanelLeftOpen
          size={19}
          aria-hidden="true"
        />{:else}<PanelLeftClose size={19} aria-hidden="true" />{/if}
    </button>
  </div>
  {#if ready}
    <nav aria-label="Dashboard">
      {#each sections as item (item.id)}
        <a
          href={"#" + item.id}
          aria-current={current === item.id ? "page" : undefined}
          aria-label={item.label}
          title={item.label}
        >
          <item.icon size={20} strokeWidth={1.75} aria-hidden="true" />
          <span class="full">{item.label}</span><span
            class="short"
            aria-hidden="true">{item.short}</span
          >
        </a>
      {/each}
    </nav>
  {/if}
  <div class="session">
    {#if demo}
      <a
        class="leave"
        href="/login"
        aria-label="Leave sample"
        title="Leave sample"
        ><LogOut size={18} aria-hidden="true" /><span>Leave sample</span></a
      >
    {:else if ready}
      <Account {auth} compact={collapsed} />
    {/if}
  </div>
</header>

<style>
  .rail {
    position: sticky;
    top: 0;
    align-self: start;
    height: 100dvh;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
    padding: var(--space-6) var(--space-3) var(--space-4);
    background: var(--rail);
    color: var(--rail-ink);
  }
  .home {
    width: fit-content;
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-control);
    color: inherit;
    text-decoration: none;
  }
  .home :global(.plus) {
    color: var(--rail-muted);
  }
  .short {
    display: none;
  }
  nav {
    display: grid;
    gap: var(--space-1);
  }
  nav a,
  .leave {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-control);
    color: var(--rail-muted);
    font-size: var(--text-sm);
    font-weight: 600;
    text-decoration: none;
  }
  nav a:hover:not([aria-current]),
  .leave:hover {
    background: var(--rail-line);
    color: var(--rail-ink);
  }
  nav a[aria-current] {
    background: var(--rail-active);
    color: var(--rail-active-ink);
  }
  .rail :global(:focus-visible) {
    outline-color: var(--rail-ink);
  }
  .session {
    margin-top: auto;
    padding-top: var(--space-4);
    border-top: 1px solid var(--rail-line);
  }

  .rail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.3rem;
  }
  .rail-toggle {
    display: grid;
    place-items: center;
    min-width: 2.5rem;
    min-height: 2.5rem;
    border-radius: var(--radius-control);
    color: var(--rail-ink);
  }
  .rail-toggle:hover {
    background: var(--rail-line);
  }
  @media (min-width: 48rem) {
    .rail.collapsed {
      padding-inline: 0.75rem;
      align-items: center;
      gap: var(--space-4);
    }
    .collapsed .rail-header {
      flex-direction: column;
    }
    .collapsed .home {
      padding-inline: 0;
    }
    .collapsed nav a,
    .collapsed .leave {
      width: 2.75rem;
      justify-content: center;
      padding-inline: 0;
    }
    .collapsed .full,
    .collapsed .leave span {
      display: none;
    }
  }

  /* Narrow: bottom tab bar. */
  @media (max-width: 47.99rem) {
    .rail {
      position: fixed;
      inset: auto 0 0 0;
      height: auto;
      flex-direction: row;
      align-items: stretch;
      gap: 0;
      padding: var(--space-1) var(--space-2)
        calc(var(--space-1) + env(safe-area-inset-bottom));
      border-top: 1px solid var(--rail-line);
    }
    .rail-header,
    .full {
      display: none;
    }
    .short {
      display: inline;
    }
    nav {
      flex: 1;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      gap: var(--space-1);
    }
    nav a,
    .leave {
      flex-direction: column;
      justify-content: center;
      gap: 0.125rem;
      min-height: 3.25rem;
      padding: var(--space-1);
      font-size: var(--text-xs);
    }
    /* On phones, Account and Leave sample live in the page header. */
    .session {
      display: none;
    }
  }
</style>
