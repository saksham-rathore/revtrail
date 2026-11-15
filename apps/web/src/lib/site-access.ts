import { eq } from "@revtrail/db";
import { sites } from "@revtrail/db/schema";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { findOwnedSite, listSites as querySites } from "@/lib/queries/sites";

export const DEMO_SITE_ID = "site_demo";

export async function requireUser() {
  const { auth } = await import("@/lib/auth");
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  return session.user;
}

export async function requireSite(siteId: string) {
  const user = await requireUser();
  const db = await getDb();
  const site = await findOwnedSite(db, siteId, user.id);
  if (!site) notFound();
  return site;
}

/** Load the seeded public demo site without consulting request input or user ownership. */
export async function getDemoSite() {
  const [site] = await (await getDb())
    .select()
    .from(sites)
    .where(eq(sites.id, DEMO_SITE_ID))
    .limit(1);
  return site ?? null;
}

export async function listSites(userId: string) {
  return querySites(await getDb(), userId);
}
