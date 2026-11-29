<script lang="ts">
  import { page } from "$app/state";
  import {
    CalendarClock,
    CalendarDays,
    CalendarRange,
    GraduationCap,
    LayoutGrid,
    LogOut,
  } from "@lucide/svelte";
  import type { AuthSession } from "$lib/auth.svelte";
  import Brand from "$lib/ui/Brand.svelte";
  import Account from "./Account.svelte";

  let {
    auth,
    demo,
    ready,
    view,
  }: {
    auth: AuthSession;
    demo: boolean;
    ready: boolean;
    view: string;
  } = $props();

  const sections = [
    { id: "agenda", label: "Today", icon: CalendarDays, mobile: true },
    { id: "week", label: "Week", icon: CalendarRange, mobile: true },
    { id: "due", label: "Due", icon: CalendarClock, mobile: true },
    { id: "record", label: "Record", icon: GraduationCap, mobile: true },
    { id: "services", label: "Services", icon: LayoutGrid, mobile: true },
  ];
  const current = $derived.by(() => {
    const hash = page.url.hash.slice(1);
    if (!hash || hash === "agenda" || hash === "week" || hash === "dashboard")
      return view === "week" ? "week" : "agenda";
    return hash;
  });
</script>

<header class="rail">
  <a class="home" href="#dashboard" aria-label="MIA++, go to the top"
    ><Brand compact /></a
  >
  {#if ready}
    <nav aria-label="Dashboard">
      {#each sections as item (item.id)}
        <a
          href={"#" + item.id}
          class:desktop-only={!item.mobile}
          aria-current={current === item.id ? "location" : undefined}
        >
          <item.icon size={20} strokeWidth={1.75} aria-hidden="true" />
          <span>{item.label}</span>
        </a>
      {/each}
    </nav>
  {/if}
  <div class="session">
    {#if demo}
      <a class="leave" href="/login"
        ><LogOut size={18} aria-hidden="true" /><span>Leave sample</span></a
      >
    {:else if ready}
      <Account {auth} />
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

  /* Mid widths: icon rail with short labels underneath. */
  @media (min-width: 48rem) and (max-width: 79.99rem) {
    .rail {
      padding-inline: var(--space-2);
      align-items: center;
    }
    nav a,
    .leave {
      flex-direction: column;
      gap: 0.125rem;
      min-width: 4rem;
      padding: var(--space-2) var(--space-1);
      font-size: var(--text-xs);
      text-align: center;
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
    .home {
      display: none;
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
    .desktop-only {
      display: none !important;
    }
    /* On phones, Account and Leave sample live in the page header. */
    .session {
      display: none;
    }
  }
</style>
