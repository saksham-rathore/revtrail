import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "tracker",
    maxWorkers: 1,
    include: ["src/**/*.test.ts"],
  },
});
