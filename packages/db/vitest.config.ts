import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "db",
    maxWorkers: 1,
    include: ["test/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
