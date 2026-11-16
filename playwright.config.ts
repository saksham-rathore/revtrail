import { defineConfig } from "@playwright/test";

process.env.E2E_DATABASE_URL ??= "postgres://e2e:e2e@127.0.0.1:55432/revtrail_e2e";
const webPort = process.env.E2E_WEB_PORT ?? "3300";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    baseURL: `http://localhost:${webPort}`,
    browserName: "chromium",
    headless: true,
    trace: "retain-on-failure",
  },
});
