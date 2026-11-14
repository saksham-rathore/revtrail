import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["apps/tracker/vitest.config.ts", "packages/db/vitest.config.ts"],
  },
});
