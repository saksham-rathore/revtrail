import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      "apps/tracker/vitest.config.ts",
      "apps/web/vitest.config.ts",
      "packages/db/vitest.config.ts",
      "packages/revtrail/vitest.config.ts",
      "packages/trail/vitest.config.ts",
    ],
  },
});
