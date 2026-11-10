import { afterEach, describe, expect, it, vi } from "vitest";

describe("getEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("rejects a placeholder auth secret in production at runtime", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("DATABASE_URL", "postgres://dbuser:dbpass@localhost:5432/revtrail");
    vi.stubEnv("BETTER_AUTH_SECRET", "placeholder-secret-for-local-development-only-32chars");
    vi.stubEnv("BETTER_AUTH_URL", "https://revtrail.example.test");
    vi.stubEnv("GITHUB_CLIENT_ID", "github-client-id");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "github-client-secret");
    vi.stubEnv("GOOGLE_CLIENT_ID", "google-client-id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "google-client-secret");
    vi.stubEnv("EMAIL_FROM", "Revtrail <hello@revtrail.example.test>");

    const { getEnv } = await import("./env");

    expect(() => getEnv()).toThrow(
      "BETTER_AUTH_SECRET must be set to a real, non-placeholder secret at runtime.",
    );
  });
});
