<script lang="ts">
  import Button from "$lib/components/ui/Button.svelte";
  import Dialog from "$lib/components/ui/Dialog.svelte";
  import Notice from "$lib/components/ui/Notice.svelte";
  import Spinner from "$lib/components/ui/Spinner.svelte";
  import { t } from "$lib/i18n/locale.svelte";
  import { updates } from "./updates.svelte";
</script>

<Dialog bind:open={updates.open} title={t("Updates")} width="24rem">
  {#if updates.ready}
    <p>
      {t(
        "MIA++ {version} is ready. Restart now, or it installs when you close the app.",
        { version: updates.ready },
      )}
    </p>
  {:else if updates.checking}
    <div class="working" role="status">
      <Spinner size={16} />
      {updates.downloading
        ? t("Downloading the update…")
        : t("Checking for an update…")}
    </div>
  {:else if updates.error}
    <Notice tone="danger" live>
      {t("Couldn't check for updates. Try again.")}
    </Notice>
  {:else if updates.checked}
    <p>{t("You're on the latest version.")}</p>
  {/if}
  {#snippet footer()}
    <Button variant="ghost" onclick={() => (updates.open = false)}>
      {t(updates.ready ? "Later" : "Close")}
    </Button>
    {#if updates.ready}
      <Button
        variant="primary"
        loading={updates.restarting}
        onclick={() => updates.restart()}
      >
        {t("Restart now")}
      </Button>
    {:else}
      <Button
        variant="primary"
        loading={updates.checking}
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
