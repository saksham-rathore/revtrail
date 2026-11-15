import { apiKeys } from "@revtrail/db/schema";
import { insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { assertKeyCanAccessSite, createApiKey, revokeApiKey, verifyApiKey } from "@/lib/api-keys";

describe("API keys", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;

  beforeEach(async () => {
    testDb = await createPglite();
    await insertUser(testDb.db, "owner");
    await insertUser(testDb.db, "another-owner");
    await insertSite(testDb.db, { id: "site_owner", ownerId: "owner" });
    await insertSite(testDb.db, { id: "site_other", ownerId: "another-owner" });
  });

  afterEach(async () => {
    await testDb.close();
  });

  it("creates a one-time plaintext key, verifies it, and revokes it", async () => {
    const created = await createApiKey(testDb.db, {
      userId: "owner",
      name: "Production",
      scope: "write",
      siteIds: ["site_owner"],
    });

    expect(created.key).toMatch(/^rt_live_[A-Za-z0-9]{32}$/);
    expect(created.prefix).toBe(created.key.slice(0, 12));
    expect(created.scope).toBe("write");
    expect(created.siteIds).toEqual(["site_owner"]);

    const [stored] = await testDb.db.select().from(apiKeys);
    expect(stored?.keyHash).toMatch(/^[a-f0-9]{64}$/);
    expect(stored?.keyHash).not.toBe(created.key);

    const verified = await verifyApiKey(testDb.db, `Bearer ${created.key}`);
    expect(verified).toEqual({
      keyId: created.id,
      userId: "owner",
      scope: "write",
      siteIds: ["site_owner"],
    });
    expect(await verifyApiKey(testDb.db, "rt_live_not-a-key")).toBeNull();

    expect(verified).not.toBeNull();
    expect(await assertKeyCanAccessSite(testDb.db, verified!, "site_owner")).toBe(true);
    expect(await assertKeyCanAccessSite(testDb.db, verified!, "site_other")).toBe(false);

    expect(await revokeApiKey(testDb.db, { userId: "owner", keyId: created.id })).toBe(true);
    expect(await revokeApiKey(testDb.db, { userId: "owner", keyId: created.id })).toBe(false);
    expect(await verifyApiKey(testDb.db, created.key)).toBeNull();
  });

  it("rejects creating a restricted key for a site the user does not own", async () => {
    await expect(
      createApiKey(testDb.db, {
        userId: "owner",
        name: "Wrong site",
        siteIds: ["site_other"],
      }),
    ).rejects.toThrow("Every API key site must belong to the user.");
  });
});
