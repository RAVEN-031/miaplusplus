<script lang="ts">
  import Button from "$lib/components/ui/Button.svelte";
  import Dialog from "$lib/components/ui/Dialog.svelte";
  import Notice from "$lib/components/ui/Notice.svelte";
  import Spinner from "$lib/components/ui/Spinner.svelte";
  import { t } from "$lib/i18n/locale.svelte";
  import { updates } from "./updates.svelte";

  const phase = $derived(updates.phase);
</script>

<Dialog bind:open={updates.open} title={t("Updates")} width="24rem">
  {#if phase.kind === "ready"}
    <p>
      {t(
        "MIA++ {version} is ready. Restart now, or it installs when you close the app.",
        { version: phase.version },
      )}
    </p>
  {:else if phase.kind === "checking"}
    <div class="working" role="status">
      <Spinner size={16} />
      {phase.downloading
        ? t("Downloading the update…")
        : t("Checking for an update…")}
    </div>
  {:else if phase.kind === "failed"}
    <Notice tone="danger" live>
      {t("Couldn't check for updates. Try again.")}
    </Notice>
  {:else if phase.kind === "latest"}
    <p>{t("You're on the latest version.")}</p>
  {/if}
  {#snippet footer()}
    <Button variant="ghost" onclick={() => (updates.open = false)}>
      {t(phase.kind === "ready" ? "Later" : "Close")}
    </Button>
    {#if phase.kind === "ready"}
      <Button
        variant="primary"
        loading={phase.restarting}
        onclick={() => updates.restart()}
      >
        {t("Restart now")}
      </Button>
    {:else}
      <Button
        variant="primary"
        loading={phase.kind === "checking"}
        onclick={() => updates.check()}
      >
        {t("Check for updates")}
      </Button>
    {/if}
  {/snippet}
</Dialog>

<style>
  .working {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
</style>
