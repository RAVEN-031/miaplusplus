import type { Message } from "$lib/i18n/messages";

export type Position = { latitude: number; longitude: number };
export type LocationProblem =
  "denied" | "unavailable" | "timeout" | "unsupported";

/** Windows gets the exact settings page; other systems a general hint. */
const windows =
  typeof navigator !== "undefined" && /Windows/.test(navigator.userAgent);

export const locationMessages: Record<LocationProblem, Message> = {
  denied: windows
    ? "MIA++ is not allowed to use your location. Allow it, and turn on location in Windows Settings › Privacy & security › Location."
    : "MIA++ is not allowed to use your location. Allow it in your system settings, and turn on location.",
  unavailable: windows
    ? "Your location could not be found. Check that location is on in Windows Settings › Privacy & security › Location."
    : "Your location could not be found. Check that location is on in your system settings.",
  timeout: "Finding your location took too long. Try again.",
  unsupported: "This device cannot share its location.",
};

function read(options: PositionOptions): Promise<Position> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      reject,
      options,
    ),
  );
}

function problem(error: unknown): LocationProblem {
  const code = (error as GeolocationPositionError | undefined)?.code;
  if (code === 1) return "denied";
  if (code === 3) return "timeout";
  return "unavailable";
}

/**
 * The device's position, read as MIA's own form does: a precise fix first,
 * then a coarser one (which may be up to a minute old) if that fails.
 */
export async function currentPosition(): Promise<
  { ok: true; position: Position } | { ok: false; problem: LocationProblem }
> {
  if (typeof navigator === "undefined" || !navigator.geolocation)
    return { ok: false, problem: "unsupported" };
  try {
    return {
      ok: true,
      position: await read({
        enableHighAccuracy: true,
        timeout: 8_000,
        maximumAge: 0,
      }),
    };
  } catch (error) {
    if (problem(error) === "denied") return { ok: false, problem: "denied" };
    try {
      return {
        ok: true,
        position: await read({
          enableHighAccuracy: false,
          timeout: 10_000,
          maximumAge: 60_000,
        }),
      };
    } catch (again) {
      return { ok: false, problem: problem(again) };
    }
  }
}
