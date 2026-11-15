import { desc, eq, sql } from "@revtrail/db";
import { sites, subscriptions } from "@revtrail/db/schema";
import { and } from "drizzle-orm";
import { z } from "zod";
import { normalizeDomain } from "@/lib/domain";
import { getPlan } from "@/lib/plans";

const validTimezone = (timezone: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

export const createSiteInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name for this site.")
    .max(80, "Use 80 characters or fewer."),
  domain: z.string().trim().min(1, "Enter your website domain.").max(300),
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .refine(validTimezone, "Choose a valid IANA timezone."),
});

export const updateSiteInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name for this site.")
    .max(80, "Use 80 characters or fewer."),
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .refine(validTimezone, "Choose a valid IANA timezone."),
});

export class DuplicateSiteDomainError extends Error {}
export class SiteLimitError extends Error {}

type Database = Awaited<ReturnType<typeof import("@/lib/db").getDb>>;
type NewSiteInput = z.infer<typeof createSiteInputSchema>;

export async function listSites(db: Database, ownerId: string) {
  return db.select().from(sites).where(eq(sites.ownerId, ownerId)).orderBy(desc(sites.createdAt));
}

export async function findOwnedSite(db: Database, siteId: string, ownerId: string) {
  const [site] = await db
    .select()
    .from(sites)
    .where(and(eq(sites.id, siteId), eq(sites.ownerId, ownerId)))
    .limit(1);
  return site ?? null;
}

export async function createSite(db: Database, ownerId: string, input: NewSiteInput) {
  const domain = normalizeDomain(input.domain);

  return db.transaction(async (tx) => {
    // Serializing creates on the owning user row keeps the 10-site cap race-safe.
    await tx.execute(sql`select id from "user" where id = ${ownerId} for update`);

    const [existing] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(sites)
      .where(eq(sites.ownerId, ownerId));

    const duplicate = await tx
      .select({ id: sites.id })
      .from(sites)
      .where(and(eq(sites.ownerId, ownerId), eq(sites.domain, domain)))
      .limit(1);
    if (duplicate.length)
      throw new DuplicateSiteDomainError("You already have a site for this domain.");
    const [subscription] = await tx
      .select({ plan: subscriptions.plan })
      .from(subscriptions)
      .where(eq(subscriptions.userId, ownerId))
      .limit(1);
    const plan = getPlan(subscription?.plan);
    if (Number(existing?.count ?? 0) >= plan.siteLimit) {
      throw new SiteLimitError(
        `Your ${plan.name} plan includes ${plan.siteLimit} ${plan.siteLimit === 1 ? "site" : "sites"}. Upgrade your plan at /dashboard/account/billing to add another.`,
      );
    }

    const [site] = await tx
      .insert(sites)
      .values({ ownerId, name: input.name, domain, timezone: input.timezone })
      .returning();
    return site;
  });
}

export async function updateSite(
  db: Database,
  siteId: string,
  ownerId: string,
  input: z.infer<typeof updateSiteInputSchema>,
) {
  const [site] = await db
    .update(sites)
    .set({ name: input.name, timezone: input.timezone })
    .where(and(eq(sites.id, siteId), eq(sites.ownerId, ownerId)))
    .returning();
  return site ?? null;
}

export async function deleteSite(db: Database, siteId: string, ownerId: string) {
  const [site] = await db
    .delete(sites)
    .where(and(eq(sites.id, siteId), eq(sites.ownerId, ownerId)))
    .returning({ id: sites.id });
  return site ?? null;
}
