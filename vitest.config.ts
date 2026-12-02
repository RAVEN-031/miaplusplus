import { defineConfig } from "vitest/config";

// Unit tests cover pure logic only, so they skip the SvelteKit plugin.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
