/**
 * The message to show for a failed Tauri command. Commands reject with a
 * sentence written for the student; anything else gets the caller's fallback.
 */
export function errorMessage(error: unknown, fallback: string): string {
  return typeof error === "string" ? error : fallback;
}
