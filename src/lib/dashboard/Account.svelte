<script lang="ts">
  import { BookOpen, GraduationCap, Layers, UserRound } from "@lucide/svelte";
  import { appNames, type AuthSession } from "$lib/auth.svelte";
  import { Badge, Button, Dialog } from "$lib/ui";

  let { auth }: { auth: AuthSession } = $props();
  let open = $state(false);
  let confirmLogout = $state(false);
  const account = $derived(
    auth.status.name || auth.status.username || "ITS account",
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
  aria-label="Account"
  title="Account"
  onclick={() => {
    confirmLogout = false;
    open = true;
  }}
>
  <UserRound size={18} aria-hidden="true" /><span>Account</span>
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
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.7rem;
    border: 1px solid rgb(255 255 255 / 30%);
    border-radius: 0.55rem;
    color: var(--on-pine);
    padding: 0.6rem 0.75rem;
    font-size: 0.85rem;
    min-height: 2.75rem;
  }
  .account-trigger:hover {
    background: rgb(255 255 255 / 10%);
  }
  h3 {
    font-size: 0.75rem;
    color: var(--muted-foreground);
    font-weight: 600;
  }
  li strong {
    display: flex;
    align-items: center;
    gap: 0.65rem;
  }
  li strong :global(svg) {
    color: var(--primary);
  }
  @media (min-width: 43rem) and (max-width: 69.99rem) {
    .account-trigger span {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
  }

  ul {
    padding: 0;
    margin: 0.5rem 0 1rem;
    list-style: none;
  }
  li {
    padding: 0.75rem 0;
    border-bottom: 1px solid var(--border);
    font-size: 0.875rem;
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
    font-size: 0.8125rem;
    color: var(--muted-foreground);
    margin-top: 0.375rem;
  }
</style>
