import type { createDb } from "@revtrail/db";
import { events, sessions, sites, usageMonthly, visitors } from "@revtrail/db/schema";
import { and, desc, eq, inArray, lte, sql } from "drizzle-orm";

type RevtrailDb = ReturnType<typeof createDb>;

export const UNATTRIBUTED_ID = "unattributed";

export type RecordCustomEventInput = {
  siteId: string;
  name: string;
  props?: Record<string, string | number | boolean>;
  visitorId?: string;
  userId?: string;
  occurredAt?: Date;
  eventId?: string;
};

export type RecordedCustomEvent = {
  eventId: string;
  inserted: boolean;
  visitorId: string;
  sessionId: string;
};

export class SiteEventLimitError extends Error {
  constructor() {
    super(
      "This site has reached its event limit for the current month. Upgrade your plan to resume event collection.",
    );
    this.name = "SiteEventLimitError";
  }
}

/** Insert custom server events and their monthly usage in one transaction. */
export async function recordCustomEvents(
  db: RevtrailDb,
  input: readonly RecordCustomEventInput[],
  now = new Date(),
): Promise<RecordedCustomEvent[]> {
  if (input.length === 0) return [];

  const occurred = input.map((event) => ({
    ...event,
    eventId: event.eventId ?? crypto.randomUUID(),
    occurredAt: event.occurredAt ?? now,
  }));

  return db.transaction(async (transaction) => {
    const siteIds = [...new Set(occurred.map((event) => event.siteId))];
    const siteRows = await transaction
      .select({ id: sites.id, domain: sites.domain, overLimitAt: sites.overLimitAt })
      .from(sites)
      .where(inArray(sites.id, siteIds));
    const siteById = new Map(siteRows.map((site) => [site.id, site]));

    const prepared = await Promise.all(
      occurred.map(async (event) => {
        const site = siteById.get(event.siteId);
        if (!site) throw new Error("Custom event site does not exist.");
        const link = await resolveEventLink(transaction, event);

        return {
          event,
          site,
          visitorId: link?.visitorId ?? UNATTRIBUTED_ID,
          sessionId: link?.sessionId ?? UNATTRIBUTED_ID,
          path: link?.path ?? "/",
        };
      }),
    );

    const insertedAtIndex: boolean[] = [];
    const insertedLinkByIndex: Array<{ visitorId: string; sessionId: string }> = [];
    // Insert sequentially so repeated event IDs in the same batch are treated as retries.
    for (const [index, item] of prepared.entries()) {
      const [inserted] = await transaction
        .insert(events)
        .values({
          eventId: item.event.eventId,
          siteId: item.event.siteId,
          sessionId: item.sessionId,
          visitorId: item.visitorId,
          ts: item.event.occurredAt,
          type: "custom",
          name: item.event.name,
          hostname: item.site.domain,
          path: item.path,
          props: item.event.props ?? null,
        })
        .onConflictDoNothing({ target: events.eventId })
        .returning({ eventId: events.eventId });

      insertedAtIndex[index] = inserted !== undefined;
      insertedLinkByIndex[index] = { visitorId: item.visitorId, sessionId: item.sessionId };
    }

    const insertedBySite = new Map<string, number>();
    for (const [index, item] of prepared.entries()) {
      if (!insertedAtIndex[index]) continue;
      insertedBySite.set(item.event.siteId, (insertedBySite.get(item.event.siteId) ?? 0) + 1);
    }

    for (const [siteId, count] of insertedBySite) {
      const site = siteById.get(siteId)!;
      if (isCurrentUtcMonth(site.overLimitAt, now)) throw new SiteEventLimitError();

      await transaction
        .insert(usageMonthly)
        .values({ siteId, month: utcMonth(now), events: count })
        .onConflictDoUpdate({
          target: [usageMonthly.siteId, usageMonthly.month],
          set: { events: sql`${usageMonthly.events} + ${count}` },
        });
    }

    return occurred.map((event, index) => {
      const link = insertedLinkByIndex[index]!;
      return {
        eventId: event.eventId,
        inserted: insertedAtIndex[index]!,
        visitorId: link.visitorId,
        sessionId: link.sessionId,
      };
    });
  });
}

async function resolveEventLink(
  transaction: Parameters<Parameters<RevtrailDb["transaction"]>[0]>[0],
  event: RecordCustomEventInput & { occurredAt: Date },
): Promise<{ visitorId: string; sessionId: string; path: string | null } | null> {
  const visitorCandidates: string[] = [];
  const suppliedVisitorId = event.visitorId?.trim();
  if (suppliedVisitorId && suppliedVisitorId !== UNATTRIBUTED_ID)
    visitorCandidates.push(suppliedVisitorId);

  const userId = event.userId?.trim();
  if (userId) {
    const [visitor] = await transaction
      .select({ visitorId: visitors.visitorId })
      .from(visitors)
      .where(and(eq(visitors.siteId, event.siteId), eq(visitors.userId, userId)))
      .orderBy(desc(visitors.lastSeen))
      .limit(1);
    if (visitor && !visitorCandidates.includes(visitor.visitorId))
      visitorCandidates.push(visitor.visitorId);
  }

  for (const visitorId of visitorCandidates) {
    const [session] = await transaction
      .select({
        sessionId: sessions.sessionId,
        visitorId: sessions.visitorId,
        entryPath: sessions.entryPath,
      })
      .from(sessions)
      .where(
        and(
          eq(sessions.siteId, event.siteId),
          eq(sessions.visitorId, visitorId),
          lte(sessions.startedAt, event.occurredAt),
        ),
      )
      .orderBy(desc(sessions.startedAt))
      .limit(1);

    if (session) {
      return {
        visitorId: session.visitorId,
        sessionId: session.sessionId,
        path: session.entryPath,
      };
    }
  }

  return null;
}

function utcMonth(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function isCurrentUtcMonth(value: Date | null, now: Date): boolean {
  return value !== null && utcMonth(value) === utcMonth(now);
}
