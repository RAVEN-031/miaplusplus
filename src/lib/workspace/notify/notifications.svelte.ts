import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";
import { toast } from "svelte-sonner";
import type { Notice, NotifyPrefs } from "./notify";

const prefsKey = "mia-notifications";
const sentKey = "mia-notified";
/** Sent keys are kept this long after their event, then dropped. */
const keepFor = 2 * 24 * 60 * 60_000;

type Prefs = NotifyPrefs & { enabled: boolean };

function readPrefs(): Prefs {
  const prefs: Prefs = { enabled: true, classes: true, deadlines: true };
  try {
    const saved = JSON.parse(localStorage.getItem(prefsKey) ?? "null");
    if (saved && typeof saved === "object")
      for (const name of ["enabled", "classes", "deadlines"] as const)
        if (typeof saved[name] === "boolean") prefs[name] = saved[name];
  } catch {
    // Storage can be unavailable or damaged; use the defaults.
  }
  return prefs;
}

/** Sent reminder keys, with when their event happens, minus expired ones. */
function readSent(now: number): Map<string, number> {
  const sent = new Map<string, number>();
  try {
    const saved = JSON.parse(localStorage.getItem(sentKey) ?? "null");
    if (saved && typeof saved === "object")
      for (const [key, at] of Object.entries(saved))
        if (typeof at === "number" && at + keepFor > now) sent.set(key, at);
  } catch {
    // Start fresh; at worst a reminder repeats once.
  }
  return sent;
}

/** Desktop notification preferences and the reminders already sent. */
class Notifications {
  prefs = $state<Prefs>({ enabled: true, classes: true, deadlines: true });
  #sent = new Map<string, number>();
  #permission: Promise<boolean> | null = null;

  /** Read saved state. Call once in the desktop app. */
  load(now = Date.now()) {
    this.prefs = readPrefs();
    this.#sent = readSent(now);
    this.#saveSent();
  }

  get sent(): ReadonlySet<string> {
    return new Set(this.#sent.keys());
  }

  async set(name: keyof Prefs, value: boolean) {
    if (name === "enabled" && value) {
      this.#permission = null;
      if (!(await this.#allowed())) return;
    }
    this.prefs[name] = value;
    try {
      localStorage.setItem(prefsKey, JSON.stringify(this.prefs));
    } catch {
      // Keep the choice for this session only.
    }
  }

  /** Show the notices and remember them so they are not sent again. */
  async deliver(notices: Notice[]) {
    if (!notices.length) return;
    // Mark first, so a tick during the permission check cannot send twice.
    for (const notice of notices) this.#sent.set(notice.key, notice.at);
    this.#saveSent();
    if (!(await this.#allowed())) return;
    for (const { title, body } of notices) sendNotification({ title, body });
  }

  /** Ask the OS once per session; turn reminders off if it says no. */
  #allowed() {
    this.#permission ??= (async () => {
      try {
        if (await isPermissionGranted()) return true;
        if ((await requestPermission()) === "granted") return true;
      } catch {
        // Treat a failed check as a refusal.
      }
      this.prefs.enabled = false;
      toast.error(
        "Desktop notifications are blocked. Allow them for MIA++ in your system settings, then turn them on again.",
      );
      return false;
    })();
    return this.#permission;
  }

  #saveSent() {
    try {
      localStorage.setItem(
        sentKey,
        JSON.stringify(Object.fromEntries(this.#sent)),
      );
    } catch {
      // Not persisted; a restart may repeat a reminder.
    }
  }
}

export const notifications = new Notifications();
