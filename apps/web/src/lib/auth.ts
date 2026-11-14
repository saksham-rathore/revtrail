import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { createDb, schema } from "@revtrail/db";
import { betterAuth } from "better-auth";
import { getEnv } from "@/lib/env";

const env = getEnv();
const db = createDb(env.DATABASE_URL);

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  socialProviders: {
    github: {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    },
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
  advanced: {
    ipAddress: {
      disableIpTracking: true,
    },
  },
});
