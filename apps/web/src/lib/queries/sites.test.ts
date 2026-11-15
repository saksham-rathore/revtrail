import { subscriptions } from "@revtrail/db/schema";
import { insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { describe, expect, it } from "vitest";
import {
  createSite,
  createSiteInputSchema,
  SiteLimitError,
  updateSiteInputSchema,
} from "@/lib/queries/sites";

describe("site input validation", () => {
  it("accepts a valid site and IANA timezone", () => {
    expect(
      createSiteInputSchema.safeParse({
        name: "Docs",
        domain: "docs.example.com",
        timezone: "Europe/Paris",
      }).success,
    ).toBe(true);
  });

  it("rejects blank names and invalid timezones", () => {
    expect(
      createSiteInputSchema.safeParse({ name: " ", domain: "example.com", timezone: "UTC" })
        .success,
    ).toBe(false);
    expect(
      updateSiteInputSchema.safeParse({ name: "Site", timezone: "Mars/Olympus" }).success,
    ).toBe(false);
  });

  it("enforces the user's plan site limit and includes the billing upgrade path", async () => {
    const { db, close } = await createPglite();
    try {
      await insertUser(db, "site_limit_owner");
      await insertSite(db, { id: "first_site", ownerId: "site_limit_owner" });

      const result = await createSite(db, "site_limit_owner", {
        name: "Second site",
        domain: "second.example.test",
        timezone: "UTC",
      }).catch((error: unknown) => error);
      expect(result).toBeInstanceOf(SiteLimitError);
      expect((result as Error).message).toContain("/dashboard/account/billing");

      await db
        .insert(subscriptions)
        .values({ userId: "site_limit_owner", plan: "starter", status: "active" });
      for (let index = 2; index <= 5; index += 1) {
        await createSite(db, "site_limit_owner", {
          name: `Site ${index}`,
          domain: `site-${index}.example.test`,
          timezone: "UTC",
        });
      }
      const sixthSite = await createSite(db, "site_limit_owner", {
        name: "Site six",
        domain: "site-6.example.test",
        timezone: "UTC",
      }).catch((error: unknown) => error);
      expect(sixthSite).toBeInstanceOf(SiteLimitError);
      expect((sixthSite as Error).message).toContain("Starter plan includes 5 sites");
    } finally {
      await close();
    }
  });
});
