import { invoke } from "@tauri-apps/api/core";

export class DashboardSource<T> {
  data = $state<T | null>(null);
  loading = $state(false);
  error = $state("");
  #revision = 0;

  constructor(
    private command: string,
    private service: string,
  ) {}

  async load(args?: Record<string, unknown>) {
    if (this.loading) return;
    const revision = ++this.#revision;
    this.loading = true;
    this.error = "";
    try {
      const data = await invoke<T>(this.command, args);
      if (revision === this.#revision) this.data = data;
    } catch (error) {
      if (revision === this.#revision) {
        this.error =
          typeof error === "string"
            ? error
            : `Could not refresh ${this.service}. Please try again.`;
      }
    } finally {
      if (revision === this.#revision) this.loading = false;
    }
  }

  clear() {
    this.#revision++;
    this.data = null;
    this.error = "";
    this.loading = false;
  }
}
