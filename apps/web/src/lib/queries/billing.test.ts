import { subscriptions, usageMonthly } from "@revtrail/db/schema";
import { insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getBillingOverview } from "@/lib/queries/billing";

describe("billing overview query", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;

  beforeEach(async () => {
    testDb = await createPglite();
    await insertUser(testDb.db, "billing_query_owner");
    await insertUser(testDb.db, "billing_query_other");
    await insertSite(testDb.db, { id: "billing_query_site_a", ownerId: "billing_query_owner" });
    await insertSite(testDb.db, { id: "billing_query_site_b", ownerId: "billing_query_owner" });
    await insertSite(testDb.db, { id: "billing_query_other_site", ownerId: "billing_query_other" });
  });

  afterEach(async () => testDb.close());

  it("sums only this user's sites for the current UTC month", async () => {
    const { db } = testDb;
    await db
      .insert(subscriptions)
      .values({ userId: "billing_query_owner", plan: "starter", status: "active" });
    await db.insert(usageMonthly).values([
      { siteId: "billing_query_site_a", month: "2026-11", events: 25 },
      { siteId: "billing_query_site_b", month: "2026-11", events: 10 },
      { siteId: "billing_query_site_a", month: "2026-10", events: 900 },
      { siteId: "billing_query_other_site", month: "2026-11", events: 500 },
    ]);

    const overview = await getBillingOverview(
      db,
      "billing_query_owner",
      new Date("2026-11-15T12:00:00.000Z"),
    );

    expect(overview).toMatchObject({ month: "2026-11", events: 35, plan: { id: "starter" } });
    expect(overview.sites).toEqual([
      {
        id: "billing_query_site_a",
        name: "billing_query_site_a",
        domain: "billing_query_site_a.example.test",
        events: 25,
      },
      {
        id: "billing_query_site_b",
        name: "billing_query_site_b",
        domain: "billing_query_site_b.example.test",
        events: 10,
      },
    ]);
  });
});
