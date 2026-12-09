import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { createDb, schema } from "@revtrail/db";
import { betterAuth } from "better-auth";
import { sendEmail } from "@/lib/email";
import { getEnv, getOAuthProviders, isAuthEmailEnabled } from "@/lib/env";
import { createSecondaryStorage, getRedis } from "@/lib/redis";

const env = getEnv();
const db = createDb(env.DATABASE_URL);
const redis = getRedis();
const secondaryStorage = redis ? createSecondaryStorage(redis) : undefined;
const authEmailEnabled = isAuthEmailEnabled();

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
  ...(secondaryStorage ? { secondaryStorage } : {}),
  session: {
    storeSessionInDatabase: true,
  },
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  socialProviders: getOAuthProviders(),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: authEmailEnabled,
    minPasswordLength: 8,
    ...(authEmailEnabled && {
      sendResetPassword: async ({ user, url }) => {
        const name = escapeHtml(user.name);
        const link = escapeHtml(url);
        await sendEmail({
          to: user.email,
          subject: "Reset your Revtrail password",
          html: `<p>Hi ${name},</p><p>Use the link below to choose a new password.</p><p><a href="${link}">Reset password</a></p>`,
          text: `Hi ${user.name},\n\nChoose a new password: ${url}`,
        });
      },
    }),
  },
  ...(authEmailEnabled && {
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        const name = escapeHtml(user.name);
        const link = escapeHtml(url);
        await sendEmail({
          to: user.email,
          subject: "Verify your Revtrail email",
          html: `<p>Hi ${name},</p><p>Confirm your email address to finish setting up Revtrail.</p><p><a href="${link}">Verify email</a></p>`,
          text: `Hi ${user.name},\n\nVerify your email address: ${url}`,
        });
      },
    },
  }),
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    storage: secondaryStorage ? "secondary-storage" : "memory",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 5 },
      "/send-verification-email": { window: 60, max: 5 },
      "/reset-password": { window: 60, max: 5 },
    },
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"],
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => ({ data: { ...session, ipAddress: null } }),
      },
    },
  },
});

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}
