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

  it("requires Upstash Redis credentials in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("DATABASE_URL", "postgres://dbuser:dbpass@localhost:5432/revtrail");
    vi.stubEnv("BETTER_AUTH_SECRET", "a-real-production-secret-with-more-than-32-chars");
    vi.stubEnv("BETTER_AUTH_URL", "https://auth.revtrail.test");
    vi.stubEnv("GITHUB_CLIENT_ID", "github-client-id");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "github-client-secret");
    vi.stubEnv("GOOGLE_CLIENT_ID", "google-client-id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "google-client-secret");
    vi.stubEnv("EMAIL_FROM", "Revtrail <hello@revtrail.test>");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("NEXT_PUBLIC_TRACKER_URL", "https://tracker.revtrail.test");

    const { getEnv } = await import("./env");

    expect(() => getEnv()).toThrow(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required in production.",
    );
  });

  it("requires the tracker URL in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("DATABASE_URL", "postgres://dbuser:dbpass@localhost:5432/revtrail");
    vi.stubEnv("BETTER_AUTH_SECRET", "a-real-production-secret-with-more-than-32-chars");
    vi.stubEnv("BETTER_AUTH_URL", "https://auth.revtrail.test");
    vi.stubEnv("GITHUB_CLIENT_ID", "github-client-id");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "github-client-secret");
    vi.stubEnv("GOOGLE_CLIENT_ID", "google-client-id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "google-client-secret");
    vi.stubEnv("EMAIL_FROM", "Revtrail <hello@revtrail.test>");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.revtrail.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "upstash-production-token");
    vi.stubEnv("NEXT_PUBLIC_TRACKER_URL", "");

    const { getEnv } = await import("./env");

    expect(() => getEnv()).toThrow("NEXT_PUBLIC_TRACKER_URL is required in production.");
  });

  it("allows production login configuration without social login, billing, or email delivery credentials", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("DATABASE_URL", "postgres://dbuser:dbpass@localhost:5432/revtrail");
    vi.stubEnv("BETTER_AUTH_SECRET", "a-real-production-secret-with-more-than-32-chars");
    vi.stubEnv("BETTER_AUTH_URL", "https://auth.revtrail.test");
    vi.stubEnv("GITHUB_CLIENT_ID", "placeholder-github-client-id");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "placeholder-github-client-secret");
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.revtrail.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "upstash-production-token");
    vi.stubEnv("NEXT_PUBLIC_TRACKER_URL", "https://tracker.revtrail.test");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://auth.revtrail.test");
    for (const name of [
      "DODO_API_KEY",
      "DODO_ENVIRONMENT",
      "DODO_WEBHOOK_SECRET",
      "DODO_PRODUCT_STARTER",
      "DODO_PRODUCT_GROWTH",
      "INTEGRATIONS_ENCRYPTION_KEY",
      "RESEND_API_KEY",
      "EMAIL_FROM",
    ]) {
      vi.stubEnv(name, "");
    }

    const { getEnv, getEnabledOAuthProviders } = await import("./env");

    expect(getEnv().BETTER_AUTH_URL).toBe("https://auth.revtrail.test");
    expect(getEnabledOAuthProviders()).toEqual([]);
  });

  it("ignores legacy Resend placeholders when account email is disabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PHASE", "");
    vi.stubEnv("DATABASE_URL", "postgres://dbuser:dbpass@localhost:5432/revtrail");
    vi.stubEnv("BETTER_AUTH_SECRET", "a-real-production-secret-with-more-than-32-chars");
    vi.stubEnv("BETTER_AUTH_URL", "https://auth.revtrail.test");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.revtrail.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "upstash-production-token");
    vi.stubEnv("NEXT_PUBLIC_TRACKER_URL", "https://tracker.revtrail.test");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://auth.revtrail.test");
    vi.stubEnv("AUTH_EMAIL_ENABLED", "false");
    vi.stubEnv("RESEND_API_KEY", "placeholder-resend-key");
    vi.stubEnv("EMAIL_FROM", "Revtrail <hello@yourdomain.com>");

    const { getEnv, isAuthEmailEnabled } = await import("./env");

    expect(isAuthEmailEnabled()).toBe(false);
    expect(getEnv().RESEND_API_KEY).toBeUndefined();
    expect(getEnv().EMAIL_FROM).toBeUndefined();
  });

  it("enables only providers with a complete pair of credentials", async () => {
    vi.stubEnv("GITHUB_CLIENT_ID", "github-client-id");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "");
    vi.stubEnv("GOOGLE_CLIENT_ID", "google-client-id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "google-client-secret");

    const { getOAuthProviders, getEnabledOAuthProviders } = await import("./env");

    expect(getEnabledOAuthProviders()).toEqual(["google"]);
    expect(getOAuthProviders()).toEqual({
      google: { clientId: "google-client-id", clientSecret: "google-client-secret" },
    });
  });
});
