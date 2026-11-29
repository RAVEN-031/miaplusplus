<script lang="ts">
  import { BookOpen, GraduationCap, Layers, UserRound } from "@lucide/svelte";
  import { appNames, type AuthSession } from "$lib/auth.svelte";
  import { Badge, Button, Dialog } from "$lib/ui";

  let {
    auth,
    placement = "rail",
  }: { auth: AuthSession; placement?: "rail" | "header" } = $props();
  let open = $state(false);
  let confirmLogout = $state(false);
  const account = $derived(
    auth.status.name || auth.status.username || "ITS account",
  );
  const firstName = $derived(
    auth.status.name?.trim().split(/\s+/)[0] || "Account",
  );
  const icons = {
    mia: GraduationCap,
    classroom: BookOpen,
    kemahasiswaan: Layers,
  };
  const labels = {
    connected: "Connected",
    checking: "Connecting…",
    failed: "Needs attention",
  };
</script>

<button
  type="button"
  class="account-trigger"
  class:header={placement === "header"}
  class:attention={auth.status.apps.some((app) => app.state === "failed")}
  aria-label={`Account and connections for ${account}`}
  onclick={() => {
    confirmLogout = false;
    open = true;
  }}
>
  <UserRound size={18} aria-hidden="true" /><span>{firstName}</span>
</button>

<Dialog
  bind:open
  title={account}
  description={auth.status.username ?? undefined}
>
  <h3>Connected services</h3>
  <ul aria-label="ITS connections">
    {#each auth.status.apps as app (app.app)}
      {@const ServiceIcon = icons[app.app]}
      <li>
        <div>
          <strong
            ><ServiceIcon size={16} aria-hidden="true" />{appNames[
              app.app
            ]}</strong
          >
          <Badge
            tone={app.state === "failed"
              ? "danger"
              : app.state === "connected"
                ? "info"
                : ""}
          >
            {labels[app.state]}
          </Badge>
        </div>
        {#if app.message}<p>{app.message}</p>{/if}
      </li>
    {/each}
  </ul>
  {#if auth.message || auth.status.message}
    <p role="status">{auth.message || auth.status.message}</p>
  {/if}
  {#if confirmLogout}
    <p>
      Logging out ends your myITS session and clears the saved sign-in on this
      device.
    </p>
    <div class="actions">
      <Button variant="ghost" onclick={() => (confirmLogout = false)}
        >Cancel</Button
      >
      <Button
        variant="destructive"
        disabled={auth.busy}
        onclick={() => {
          confirmLogout = false;
          void auth.action("auth_logout");
        }}>Log out</Button
      >
    </div>
  {:else}
    <div class="actions">
      {#if auth.status.apps.some((app) => app.state === "failed")}
        <Button
          variant="secondary"
          disabled={auth.busy ||
            auth.status.apps.some((app) => app.state === "checking")}
          onclick={() => auth.action("auth_connect_apps")}
          >Retry connections</Button
        >
      {/if}
      <Button
        variant="ghost"
        disabled={auth.busy}
        loading={auth.status.state === "signing_out"}
        onclick={() => (confirmLogout = true)}
      >
        {auth.status.state === "signing_out" ? "Logging out…" : "Log out"}
      </Button>
    </div>
  {/if}
</Dialog>

<style>
  .account-trigger {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    border: 0;
    border-radius: var(--radius-control);
    background: none;
    color: var(--rail-ink);
    font-size: var(--text-sm);
    font-weight: 600;
    text-align: start;
  }
  .account-trigger span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .account-trigger:hover {
    background: var(--rail-line);
  }
  .account-trigger.attention::after {
    content: "";
    position: absolute;
    top: 0.5rem;
    left: 1.75rem;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--signal);
    box-shadow: 0 0 0 2px var(--rail);
  }
  /* Header placement: on the page canvas, used on phones. */
  .account-trigger.header,
  .account-trigger.header:hover {
    flex-direction: row;
    gap: var(--space-2);
    width: auto;
    min-width: 0;
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--control-border);
    background: var(--surface);
    color: var(--foreground);
    font-size: var(--text-sm);
  }
  .account-trigger.header.attention::after {
    left: 1.6rem;
    right: auto;
    box-shadow: 0 0 0 2px var(--surface);
  }
  h3 {
    margin-top: var(--space-2);
    font: 600 var(--text-sm) / 1.3 var(--font-body);
    letter-spacing: 0;
    color: var(--muted-foreground);
  }
  li strong {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  li strong :global(svg) {
    color: var(--primary);
  }
  @media (min-width: 48rem) and (max-width: 79.99rem) {
    .account-trigger {
      flex-direction: column;
      gap: 0.125rem;
      min-width: 4rem;
      padding: var(--space-2) var(--space-1);
      font-size: var(--text-xs);
      text-align: center;
    }
    .account-trigger span {
      max-width: 4rem;
    }
    .account-trigger.attention::after {
      left: auto;
      right: 1.1rem;
    }
  }
  @media (max-width: 47.99rem) {
    .account-trigger {
      flex-direction: column;
      justify-content: center;
      gap: 0.125rem;
      min-height: 3.25rem;
      min-width: 3.75rem;
      padding: var(--space-1);
      font-size: var(--text-xs);
    }
    .account-trigger span {
      max-width: 4rem;
    }
    .account-trigger.attention::after {
      left: auto;
      right: 1rem;
    }
  }

  ul {
    padding: 0;
    margin: 0.5rem 0 1rem;
    list-style: none;
  }
  li {
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--border);
    font-size: var(--text-sm);
  }
  li > div,
  .actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .actions {
    justify-content: flex-end;
    margin-top: 1rem;
  }
  p {
    font-size: var(--text-sm);
    color: var(--muted-foreground);
    margin-top: var(--space-2);
  }
</style>
