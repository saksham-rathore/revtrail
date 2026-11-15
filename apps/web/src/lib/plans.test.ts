import { subscriptions } from "@revtrail/db/schema";
import { insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPlan, planForUser } from "@/lib/plans";

describe("plans", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;

  beforeEach(async () => {
    testDb = await createPglite();
    await insertUser(testDb.db, "owner");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await testDb.close();
  });

  it("uses the free plan when a user has no subscription row", async () => {
    await expect(planForUser(testDb.db, "owner")).resolves.toMatchObject({
      id: "free",
      monthlyPriceUsd: 0,
      eventsPerMonth: 10_000,
      siteLimit: 1,
    });
  });

  it("looks up a user's plan and reads paid product ids from the environment", async () => {
    vi.stubEnv("DODO_PRODUCT_STARTER", "pdt_starter_test");
    await testDb.db.insert(subscriptions).values({
      userId: "owner",
      plan: "starter",
      status: "active",
    });

    await expect(planForUser(testDb.db, "owner")).resolves.toMatchObject({
      id: "starter",
      monthlyPriceUsd: 9,
      eventsPerMonth: 100_000,
      siteLimit: 5,
      dodoProductId: "pdt_starter_test",
    });
    expect(getPlan("growth")).toMatchObject({
      id: "growth",
      monthlyPriceUsd: 19,
      eventsPerMonth: 1_000_000,
      siteLimit: 10,
    });
  });
});
