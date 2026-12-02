import { creditTarget } from "./record/record";

const storageKey = "mia-insights";

/** The default attendance minimum, as a share of meetings. ITS courses
 *  commonly require 80%; students can change it in Preferences. */
export const defaultAttendanceMinimum = 80;

type Stored = {
  attendanceMinimum: number;
  countExcused: boolean;
  creditTarget: number;
};

const defaults: Stored = {
  attendanceMinimum: defaultAttendanceMinimum,
  countExcused: false,
  creditTarget,
};

function clamp(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;
}

/** Sanitise whatever storage returned into usable settings. */
export function parseSettings(raw: string | null): Stored {
  let data: Partial<Record<keyof Stored, unknown>> = {};
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") data = parsed;
  } catch {
    // Fall back to the defaults below.
  }
  return {
    attendanceMinimum: clamp(
      data.attendanceMinimum,
      50,
      100,
      defaults.attendanceMinimum,
    ),
    countExcused:
      typeof data.countExcused === "boolean"
        ? data.countExcused
        : defaults.countExcused,
    creditTarget: clamp(data.creditTarget, 100, 200, defaults.creditTarget),
  };
}

/** Per-viewer preferences for the insight panels. */
class Settings {
  attendanceMinimum = $state(defaults.attendanceMinimum);
  countExcused = $state(defaults.countExcused);
  creditTarget = $state(defaults.creditTarget);

  load() {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(storageKey);
    } catch {
      // Storage can be unavailable; keep the defaults.
    }
    Object.assign(this, parseSettings(raw));
  }

  update(patch: Partial<Stored>) {
    Object.assign(
      this,
      parseSettings(
        JSON.stringify({
          attendanceMinimum: this.attendanceMinimum,
          countExcused: this.countExcused,
          creditTarget: this.creditTarget,
          ...patch,
        }),
      ),
    );
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          attendanceMinimum: this.attendanceMinimum,
          countExcused: this.countExcused,
          creditTarget: this.creditTarget,
        }),
      );
    } catch {
      // Applies for this session only.
    }
  }

  reset() {
    this.update(defaults);
  }
}

export const settings = new Settings();
