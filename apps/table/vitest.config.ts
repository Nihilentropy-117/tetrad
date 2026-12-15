import { defineConfig } from "vitest/config";

// Session tests exercise the headless engine. Playwright covers the built Svelte client.
export default defineConfig({
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
