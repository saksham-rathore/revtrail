import type { createDb } from "@revtrail/db";
import { siteIntegrations } from "@revtrail/db/schema";
import { and, eq } from "drizzle-orm";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

type RevtrailDb = ReturnType<typeof createDb>;

export async function saveDodoWebhookSecret(db: RevtrailDb, siteId: string, secret: string) {
  const encrypted = await encryptSecret(secret.trim());
  await db
    .insert(siteIntegrations)
    .values({
      siteId,
      provider: "dodo",
      webhookSecretEncrypted: encrypted,
      status: "pending",
      lastEventAt: null,
    })
    .onConflictDoUpdate({
      target: [siteIntegrations.siteId, siteIntegrations.provider],
      set: {
        webhookSecretEncrypted: encrypted,
        status: "pending",
        lastEventAt: null,
      },
    });
}

export async function getDodoWebhookSecret(db: RevtrailDb, siteId: string): Promise<string | null> {
  const [integration] = await db
    .select({ secret: siteIntegrations.webhookSecretEncrypted })
    .from(siteIntegrations)
    .where(and(eq(siteIntegrations.siteId, siteId), eq(siteIntegrations.provider, "dodo")))
    .limit(1);

  return integration ? decryptSecret(integration.secret) : null;
}

export async function getDodoIntegrationStatus(db: RevtrailDb, siteId: string) {
  const [integration] = await db
    .select({ status: siteIntegrations.status, lastEventAt: siteIntegrations.lastEventAt })
    .from(siteIntegrations)
    .where(and(eq(siteIntegrations.siteId, siteId), eq(siteIntegrations.provider, "dodo")))
    .limit(1);

  return integration ?? null;
}

export async function disconnectDodo(db: RevtrailDb, siteId: string) {
  await db
    .delete(siteIntegrations)
    .where(and(eq(siteIntegrations.siteId, siteId), eq(siteIntegrations.provider, "dodo")));
}

export async function activateDodoIntegration(db: RevtrailDb, siteId: string) {
  await db
    .update(siteIntegrations)
    .set({ status: "active", lastEventAt: new Date() })
    .where(and(eq(siteIntegrations.siteId, siteId), eq(siteIntegrations.provider, "dodo")));
}
