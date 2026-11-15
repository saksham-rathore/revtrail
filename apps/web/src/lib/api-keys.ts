import type { createDb } from "@revtrail/db";
import { type ApiKeyScope, apiKeys, sites } from "@revtrail/db/schema";
import { and, eq, inArray, isNull, lt, or } from "drizzle-orm";

type RevtrailDb = ReturnType<typeof createDb>;

const API_KEY_PREFIX = "rt_live_";
const API_KEY_LENGTH = 32;
const API_KEY_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const LAST_USED_WRITE_INTERVAL_MS = 60_000;

export type VerifiedApiKey = {
  keyId: string;
  userId: string;
  scope: ApiKeyScope;
  siteIds: string[] | null;
};

export type CreatedApiKey = {
  id: string;
  name: string;
  prefix: string;
  scope: ApiKeyScope;
  siteIds: string[] | null;
  createdAt: Date;
  key: string;
};

export async function createApiKey(
  db: RevtrailDb,
  input: {
    userId: string;
    name: string;
    scope?: ApiKeyScope;
    siteIds?: readonly string[] | null;
  },
): Promise<CreatedApiKey> {
  const name = input.name.trim();
  if (!name) throw new Error("API key name is required.");

  const siteIds =
    input.siteIds === undefined || input.siteIds === null ? null : [...new Set(input.siteIds)];
  if (siteIds && siteIds.length > 0) {
    const ownedSites = await db
      .select({ id: sites.id })
      .from(sites)
      .where(and(eq(sites.ownerId, input.userId), inArray(sites.id, siteIds)));
    if (ownedSites.length !== siteIds.length) {
      throw new Error("Every API key site must belong to the user.");
    }
  }

  const key = `${API_KEY_PREFIX}${randomBase62(API_KEY_LENGTH)}`;
  const id = `key_${randomBase62(24)}`;
  const [created] = await db
    .insert(apiKeys)
    .values({
      id,
      userId: input.userId,
      name,
      prefix: key.slice(0, 12),
      keyHash: await sha256Hex(key),
      scope: input.scope ?? "read",
      siteIds,
    })
    .returning({
      id: apiKeys.id,
      name: apiKeys.name,
      prefix: apiKeys.prefix,
      scope: apiKeys.scope,
      siteIds: apiKeys.siteIds,
      createdAt: apiKeys.createdAt,
    });

  if (!created) throw new Error("Could not create API key.");
  return { ...created, key };
}

export async function verifyApiKey(db: RevtrailDb, bearer: string): Promise<VerifiedApiKey | null> {
  const candidate = bearer.replace(/^Bearer\s+/i, "").trim();
  if (!new RegExp(`^${API_KEY_PREFIX}[A-Za-z0-9]{${API_KEY_LENGTH}}$`).test(candidate)) return null;

  const [stored] = await db
    .select({
      id: apiKeys.id,
      userId: apiKeys.userId,
      scope: apiKeys.scope,
      siteIds: apiKeys.siteIds,
      lastUsedAt: apiKeys.lastUsedAt,
    })
    .from(apiKeys)
    .where(and(eq(apiKeys.keyHash, await sha256Hex(candidate)), isNull(apiKeys.revokedAt)))
    .limit(1);

  if (!stored) return null;

  const now = new Date();
  const lastUsedCutoff = new Date(now.getTime() - LAST_USED_WRITE_INTERVAL_MS);
  if (!stored.lastUsedAt || stored.lastUsedAt < lastUsedCutoff) {
    await db
      .update(apiKeys)
      .set({ lastUsedAt: now })
      .where(
        and(
          eq(apiKeys.id, stored.id),
          isNull(apiKeys.revokedAt),
          or(isNull(apiKeys.lastUsedAt), lt(apiKeys.lastUsedAt, lastUsedCutoff)),
        ),
      );
  }

  return {
    keyId: stored.id,
    userId: stored.userId,
    scope: stored.scope,
    siteIds: stored.siteIds,
  };
}

/** Returns true only when the key allows the site and the user still owns it. */
export async function assertKeyCanAccessSite(
  db: RevtrailDb,
  key: VerifiedApiKey,
  siteId: string,
): Promise<boolean> {
  if (key.siteIds !== null && !key.siteIds.includes(siteId)) return false;

  const [ownedSite] = await db
    .select({ id: sites.id })
    .from(sites)
    .where(and(eq(sites.id, siteId), eq(sites.ownerId, key.userId)))
    .limit(1);

  return ownedSite !== undefined;
}

export async function revokeApiKey(
  db: RevtrailDb,
  input: { userId: string; keyId: string },
): Promise<boolean> {
  const [revoked] = await db
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(apiKeys.id, input.keyId), eq(apiKeys.userId, input.userId), isNull(apiKeys.revokedAt)),
    )
    .returning({ id: apiKeys.id });

  return revoked !== undefined;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomBase62(length: number): string {
  const chars: string[] = [];
  const maxUnbiasedByte = Math.floor(256 / API_KEY_ALPHABET.length) * API_KEY_ALPHABET.length;

  while (chars.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(Math.max(16, length - chars.length)));
    for (const byte of bytes) {
      if (byte >= maxUnbiasedByte) continue;
      chars.push(API_KEY_ALPHABET[byte % API_KEY_ALPHABET.length]!);
      if (chars.length === length) break;
    }
  }

  return chars.join("");
}
