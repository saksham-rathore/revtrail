import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
});

const buildDefaults = {
  DATABASE_URL: "postgres://placeholder:placeholder@localhost:5432/revtrail",
  BETTER_AUTH_SECRET: "placeholder-secret-for-local-development-only-32chars",
  BETTER_AUTH_URL: "http://localhost:3000",
  GITHUB_CLIENT_ID: "placeholder-github-client-id",
  GITHUB_CLIENT_SECRET: "placeholder-github-client-secret",
  GOOGLE_CLIENT_ID: "placeholder-google-client-id",
  GOOGLE_CLIENT_SECRET: "placeholder-google-client-secret",
};

let cachedEnv: z.infer<typeof envSchema> | undefined;

// Defaults keep static builds possible; deployed auth still needs real OAuth credentials.
export function getEnv() {
  cachedEnv ??= envSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL ?? buildDefaults.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? buildDefaults.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? buildDefaults.BETTER_AUTH_URL,
    GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID ?? buildDefaults.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET ?? buildDefaults.GITHUB_CLIENT_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? buildDefaults.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ?? buildDefaults.GOOGLE_CLIENT_SECRET,
  });

  return cachedEnv;
}
