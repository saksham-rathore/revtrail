import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "trail",
    environment: "happy-dom",
    maxWorkers: 1,
    include: ["src/**/*.test.ts"],
  },
});
