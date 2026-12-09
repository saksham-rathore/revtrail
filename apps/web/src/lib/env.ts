import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  NEXT_PUBLIC_TRACKER_URL: z.string().url().default("http://localhost:8787"),
  DODO_API_KEY: z.string().min(1).optional(),
  DODO_ENVIRONMENT: z.enum(["test_mode", "live_mode"]).default("test_mode"),
  DODO_WEBHOOK_SECRET: z.string().min(1).optional(),
  DODO_PRODUCT_STARTER: z.string().min(1).optional(),
  DODO_PRODUCT_GROWTH: z.string().min(1).optional(),
  INTEGRATIONS_ENCRYPTION_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),
});

const buildDefaults = {
  DATABASE_URL: "postgres://placeholder:placeholder@localhost:5432/revtrail",
  BETTER_AUTH_SECRET: "placeholder-secret-for-local-development-only-32chars",
  BETTER_AUTH_URL: "http://localhost:3000",
  NEXT_PUBLIC_TRACKER_URL: "http://localhost:8787",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  EMAIL_FROM: "Revtrail <hello@yourdomain.com>",
};

type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | undefined;

function isPlaceholder(value: string) {
  return /placeholder|your[-_ ]|example\.com|change[-_ ]?me|replace[-_ ]?me/i.test(value);
}

export type OAuthProvider = "github" | "google";

function oauthCredentials(id: string | undefined, secret: string | undefined) {
  const clientId = id?.trim();
  const clientSecret = secret?.trim();
  if (!clientId || !clientSecret || isPlaceholder(clientId) || isPlaceholder(clientSecret)) {
    return undefined;
  }
  return { clientId, clientSecret };
}

export function getOAuthProviders() {
  const github = oauthCredentials(process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET);
  const google = oauthCredentials(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
  return { ...(github && { github }), ...(google && { google }) };
}

export function getEnabledOAuthProviders(): OAuthProvider[] {
  const providers = getOAuthProviders();
  return (["github", "google"] as const).filter((provider) => providers[provider] !== undefined);
}

export function isAuthEmailEnabled() {
  return process.env.AUTH_EMAIL_ENABLED !== "false";
}

export function getEnv() {
  if (cachedEnv) return cachedEnv;

  const isNextBuild = process.env.NEXT_PHASE === "phase-production-build";
  const authEmailEnabled = isAuthEmailEnabled();
  if (
    !isNextBuild &&
    (!process.env.BETTER_AUTH_SECRET || isPlaceholder(process.env.BETTER_AUTH_SECRET))
  ) {
    throw new Error("BETTER_AUTH_SECRET must be set to a real, non-placeholder secret at runtime.");
  }

  const env = envSchema.parse({
    DATABASE_URL:
      process.env.DATABASE_URL || (isNextBuild ? buildDefaults.DATABASE_URL : undefined),
    BETTER_AUTH_SECRET:
      process.env.BETTER_AUTH_SECRET ||
      (isNextBuild ? buildDefaults.BETTER_AUTH_SECRET : undefined),
    BETTER_AUTH_URL:
      process.env.BETTER_AUTH_URL || (isNextBuild ? buildDefaults.BETTER_AUTH_URL : undefined),
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL || undefined,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN || undefined,
    NEXT_PUBLIC_TRACKER_URL:
      process.env.NEXT_PUBLIC_TRACKER_URL ||
      (isNextBuild ? buildDefaults.NEXT_PUBLIC_TRACKER_URL : undefined),
    DODO_API_KEY: process.env.DODO_API_KEY || undefined,
    DODO_ENVIRONMENT: process.env.DODO_ENVIRONMENT || undefined,
    DODO_WEBHOOK_SECRET: process.env.DODO_WEBHOOK_SECRET || undefined,
    DODO_PRODUCT_STARTER: process.env.DODO_PRODUCT_STARTER || undefined,
    DODO_PRODUCT_GROWTH: process.env.DODO_PRODUCT_GROWTH || undefined,
    INTEGRATIONS_ENCRYPTION_KEY: process.env.INTEGRATIONS_ENCRYPTION_KEY || undefined,
    NEXT_PUBLIC_APP_URL:
      process.env.NEXT_PUBLIC_APP_URL ||
      (isNextBuild ? buildDefaults.NEXT_PUBLIC_APP_URL : undefined),
    RESEND_API_KEY: authEmailEnabled ? process.env.RESEND_API_KEY || undefined : undefined,
    EMAIL_FROM: authEmailEnabled
      ? process.env.EMAIL_FROM || (isNextBuild ? buildDefaults.EMAIL_FROM : undefined)
      : undefined,
  });

  if (!isNextBuild) {
    const configuredValues = [
      env.DATABASE_URL,
      env.BETTER_AUTH_URL,
      env.UPSTASH_REDIS_REST_URL,
      env.UPSTASH_REDIS_REST_TOKEN,
      env.NEXT_PUBLIC_TRACKER_URL,
      env.DODO_API_KEY,
      env.DODO_WEBHOOK_SECRET,
      env.DODO_PRODUCT_STARTER,
      env.DODO_PRODUCT_GROWTH,
      env.INTEGRATIONS_ENCRYPTION_KEY,
      env.NEXT_PUBLIC_APP_URL,
      env.RESEND_API_KEY,
      env.EMAIL_FROM,
    ];
    if (configuredValues.some((value) => value !== undefined && isPlaceholder(value))) {
      throw new Error("Placeholder environment values are only allowed during next build.");
    }

    if (process.env.NODE_ENV === "production") {
      if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
        throw new Error(
          "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required in production.",
        );
      }
      if (!process.env.NEXT_PUBLIC_TRACKER_URL) {
        throw new Error("NEXT_PUBLIC_TRACKER_URL is required in production.");
      }

      if (!process.env.NEXT_PUBLIC_APP_URL) {
        throw new Error("NEXT_PUBLIC_APP_URL is required in production.");
      }
    }
  }

  cachedEnv = env;
  return cachedEnv;
}
