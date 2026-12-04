import { Channel, invoke, isTauri } from "@tauri-apps/api/core";
import { toast } from "svelte-sonner";
import { t } from "$lib/i18n/locale.svelte";

/**
 * Installed copies update themselves: a new version downloads in the
 * background, is checked against MIA++'s update key, and installs silently
 * when the app closes. Restarting installs it right away.
 */
class DesktopUpdates {
  supported = $state(false);
  open = $state(false);
  /** The version downloaded and ready to install. */
  ready = $state<string | null>(null);
  checking = $state(false);
  downloading = $state(false);
  checked = $state(false);
  error = $state(false);
  restarting = $state(false);
  #notifiedVersion: string | null = null;

  mount() {
    if (!isTauri()) return;
    let active = true;
    let firstCheck: number | undefined;
    let interval: number | undefined;
    void invoke<boolean>("desktop_update_supported")
      .then((supported) => {
        if (!active || !supported) return;
        this.supported = true;
        firstCheck = window.setTimeout(() => void this.check(true), 2500);
        interval = window.setInterval(
          () => void this.check(true),
          60 * 60 * 1000,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
      window.clearTimeout(firstCheck);
      window.clearInterval(interval);
    };
  }

  show() {
    this.open = true;
    if (!this.checked && !this.error && !this.ready) void this.check();
  }

  async check(background = false) {
    if (!this.supported || this.checking) return;
    this.checking = true;
    this.error = false;
    const progress = new Channel<null>();
    progress.onmessage = () => (this.downloading = true);
    try {
      this.ready = await invoke<string | null>("desktop_update_check", {
        progress,
      });
      this.checked = true;
      if (
        background &&
        this.ready &&
        this.#notifiedVersion !== this.ready &&
        !this.open
      ) {
        this.#notifiedVersion = this.ready;
        toast.info(t("Update ready"), {
          description: t("MIA++ {version} installs when you close the app.", {
            version: this.ready,
          }),
          action: { label: t("Restart now"), onClick: () => this.restart() },
        });
      }
    } catch {
      // A background check that fails stays quiet; the next one retries.
      if (!background) this.error = true;
    } finally {
      this.checking = false;
      this.downloading = false;
    }
  }

  async restart() {
    if (!this.ready || this.restarting) return;
    this.restarting = true;
    try {
      // The app closes and reopens on the new version.
      await invoke("desktop_update_restart");
    } catch {
      this.restarting = false;
      toast.error(t("Couldn't install the update. Try again."));
    }
  }
}

export const updates = new DesktopUpdates();
