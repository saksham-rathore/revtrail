import type { NewEvent, NewSession, NewSite, NewVisitor } from "../src/schema";
import { events, sessions, sites, user, visitors } from "../src/schema";
import type { createPglite } from "./pglite";

export type FixtureDb = Awaited<ReturnType<typeof createPglite>>["db"];

export async function insertUser(db: FixtureDb, id: string, email = `${id}@example.test`) {
  await db.insert(user).values({ id, name: id, email, emailVerified: true });
}

export async function insertSite(
  db: FixtureDb,
  overrides: { id: string; ownerId: NewSite["ownerId"] } & Partial<
    Pick<NewSite, "name" | "domain" | "timezone" | "createdAt">
  >,
) {
  const [site] = await db
    .insert(sites)
    .values({
      id: overrides.id,
      ownerId: overrides.ownerId,
      name: overrides.name ?? overrides.id,
      domain: overrides.domain ?? `${overrides.id}.example.test`,
      timezone: overrides.timezone ?? "UTC",
      ...(overrides.createdAt ? { createdAt: overrides.createdAt } : {}),
    })
    .returning();
  return site;
}

export async function insertVisitor(
  db: FixtureDb,
  overrides: Partial<NewVisitor> & Pick<NewVisitor, "siteId" | "visitorId">,
) {
  const now = new Date("2026-11-15T12:00:00.000Z");
  const [visitor] = await db
    .insert(visitors)
    .values({
      firstSeen: now,
      lastSeen: now,
      ...overrides,
    })
    .returning();
  return visitor;
}

export async function insertSession(
  db: FixtureDb,
  overrides: Partial<NewSession> &
    Pick<NewSession, "siteId" | "sessionId" | "visitorId" | "startedAt">,
) {
  const [session] = await db
    .insert(sessions)
    .values({
      lastSeen: overrides.startedAt,
      entryPath: "/",
      exitPath: "/",
      pageviews: 1,
      device: "desktop",
      screenWidth: 1440,
      ...overrides,
    })
    .returning();
  return session;
}

export async function insertEvent(
  db: FixtureDb,
  overrides: Partial<NewEvent> &
    Pick<NewEvent, "eventId" | "siteId" | "sessionId" | "visitorId" | "ts" | "type" | "path">,
) {
  const [event] = await db
    .insert(events)
    .values({
      hostname: "example.test",
      name: null,
      title: null,
      durationMs: null,
      props: null,
      revenueAmount: null,
      currency: null,
      paymentId: null,
      ...overrides,
    })
    .returning();
  return event;
}
