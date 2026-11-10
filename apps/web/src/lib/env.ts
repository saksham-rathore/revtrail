import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),
});

const buildDefaults = {
  DATABASE_URL: "postgres://placeholder:placeholder@localhost:5432/revtrail",
  BETTER_AUTH_SECRET: "placeholder-secret-for-local-development-only-32chars",
  BETTER_AUTH_URL: "http://localhost:3000",
  GITHUB_CLIENT_ID: "placeholder-github-client-id",
  GITHUB_CLIENT_SECRET: "placeholder-github-client-secret",
  GOOGLE_CLIENT_ID: "placeholder-google-client-id",
  GOOGLE_CLIENT_SECRET: "placeholder-google-client-secret",
  EMAIL_FROM: "Revtrail <hello@yourdomain.com>",
};

type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | undefined;

function isPlaceholder(value: string) {
  return /placeholder|your[-_ ]|example\.com|change[-_ ]?me|replace[-_ ]?me/i.test(value);
}

export function getEnv() {
  if (cachedEnv) return cachedEnv;

  const isNextBuild = process.env.NEXT_PHASE === "phase-production-build";
  if (!isNextBuild && (!process.env.BETTER_AUTH_SECRET || isPlaceholder(process.env.BETTER_AUTH_SECRET))) {
    throw new Error("BETTER_AUTH_SECRET must be set to a real, non-placeholder secret at runtime.");
  }

  const env = envSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL || (isNextBuild ? buildDefaults.DATABASE_URL : undefined),
    BETTER_AUTH_SECRET:
      process.env.BETTER_AUTH_SECRET || (isNextBuild ? buildDefaults.BETTER_AUTH_SECRET : undefined),
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || (isNextBuild ? buildDefaults.BETTER_AUTH_URL : undefined),
    GITHUB_CLIENT_ID:
      process.env.GITHUB_CLIENT_ID || (isNextBuild ? buildDefaults.GITHUB_CLIENT_ID : undefined),
    GITHUB_CLIENT_SECRET:
      process.env.GITHUB_CLIENT_SECRET ||
      (isNextBuild ? buildDefaults.GITHUB_CLIENT_SECRET : undefined),
    GOOGLE_CLIENT_ID:
      process.env.GOOGLE_CLIENT_ID || (isNextBuild ? buildDefaults.GOOGLE_CLIENT_ID : undefined),
    GOOGLE_CLIENT_SECRET:
      process.env.GOOGLE_CLIENT_SECRET ||
      (isNextBuild ? buildDefaults.GOOGLE_CLIENT_SECRET : undefined),
    RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
    EMAIL_FROM: process.env.EMAIL_FROM || (isNextBuild ? buildDefaults.EMAIL_FROM : undefined),
  });

  if (!isNextBuild) {
    const configuredValues = [
      env.DATABASE_URL,
      env.BETTER_AUTH_URL,
      env.GITHUB_CLIENT_ID,
      env.GITHUB_CLIENT_SECRET,
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.RESEND_API_KEY,
      env.EMAIL_FROM,
    ];
    if (configuredValues.some((value) => value !== undefined && isPlaceholder(value))) {
      throw new Error("Placeholder environment values are only allowed during next build.");
    }

    if (process.env.NODE_ENV === "production" && !env.EMAIL_FROM) {
      throw new Error("EMAIL_FROM is required in production.");
    }
  }

  cachedEnv = env;
  return cachedEnv;
}
