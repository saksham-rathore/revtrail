import { createDb, events, sessions, sql, visitors } from "@revtrail/db";
import type { QueueMessage } from "./schema";
import type { TrackerEnv, TrackerExecutionContext } from "./env";

type BatchDb = ReturnType<typeof createDb>;
type MessageGroup = {
  siteId: string;
  sessionId: string;
  visitorId: string;
  messages: QueueMessage[];
};

export type SessionAggregate = {
  siteId: string;
  sessionId: string;
  visitorId: string;
  startedAt: Date;
  lastSeen: Date;
  entryPath: string;
  exitPath: string | null;
  pageviews: number;
  referrer: string | null;
  referrerHost: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  clickId: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  device: QueueMessage["device"];
  browser: string | null;
  os: string | null;
  screenWidth: number;
  lang: string | null;
};

export type VisitorAggregate = {
  siteId: string;
  visitorId: string;
  firstSeen: Date;
  lastSeen: Date;
  userId: string | null;
  firstReferrerHost: string | null;
  firstUtmSource: string | null;
  firstUtmMedium: string | null;
  firstUtmCampaign: string | null;
};

export type GroupedBatch = { sessions: SessionAggregate[]; visitors: VisitorAggregate[] };

function compareMessages(left: QueueMessage, right: QueueMessage): number {
  const difference = Date.parse(left.ts) - Date.parse(right.ts);
  return difference || left.eventId.localeCompare(right.eventId);
}

function groupByKey(messages: QueueMessage[], keyOf: (message: QueueMessage) => string): MessageGroup[] {
  const grouped = new Map<string, MessageGroup>();
  for (const message of messages) {
    const key = keyOf(message);
    let group = grouped.get(key);
    if (!group) {
      group = { siteId: message.site, sessionId: message.sessionId, visitorId: message.visitorId, messages: [] };
      grouped.set(key, group);
    }
    group.messages.push(message);
  }
  return [...grouped.values()];
}

function sessionKey(message: QueueMessage): string {
  return `${message.site}\u0000${message.sessionId}`;
}

function visitorKey(message: QueueMessage): string {
  return `${message.site}\u0000${message.visitorId}`;
}

function toDate(message: QueueMessage): Date {
  return new Date(message.ts);
}

function buildSessionAggregate(group: MessageGroup): SessionAggregate {
  const ordered = [...group.messages].sort(compareMessages);
  const first = ordered[0];
  if (!first) throw new Error("Cannot group an empty session");
  const latest = ordered[ordered.length - 1];
  if (!latest) throw new Error("Cannot group an empty session");
  const pageviews = ordered.filter((message) => message.type === "pageview");
  const latestPageview = pageviews.at(-1);

  return {
    siteId: group.siteId,
    sessionId: group.sessionId,
    visitorId: group.visitorId,
    startedAt: toDate(first),
    lastSeen: toDate(latest),
    entryPath: first.path,
    exitPath: latestPageview?.path ?? null,
    pageviews: pageviews.length,
    referrer: first.referrer ?? null,
    referrerHost: first.referrerHost ?? null,
    utmSource: first.utm?.source ?? null,
    utmMedium: first.utm?.medium ?? null,
    utmCampaign: first.utm?.campaign ?? null,
    utmTerm: first.utm?.term ?? null,
    utmContent: first.utm?.content ?? null,
    clickId: first.clickId ?? null,
    country: first.country ?? null,
    region: first.region ?? null,
    city: first.city ?? null,
    device: first.device,
    browser: first.browser ?? null,
    os: first.os ?? null,
    screenWidth: first.screenWidth,
    lang: first.lang ?? null,
  };
}

function buildVisitorAggregate(
  group: MessageGroup,
  sessionGroups: Map<string, SessionAggregate>,
): VisitorAggregate {
  const ordered = [...group.messages].sort(compareMessages);
  const first = ordered[0];
  if (!first) throw new Error("Cannot group an empty visitor");
  const latest = ordered[ordered.length - 1];
  if (!latest) throw new Error("Cannot group an empty visitor");
  const visitorSessions = [...sessionGroups.values()]
    .filter((session) => session.siteId === group.siteId && session.visitorId === group.visitorId)
    .sort((left, right) => left.startedAt.getTime() - right.startedAt.getTime());
  const firstSession = visitorSessions[0];
  const latestIdentify = ordered
    .filter((message) => message.type === "identify" && message.userId !== undefined)
    .at(-1);

  return {
    siteId: group.siteId,
    visitorId: group.visitorId,
    firstSeen: toDate(first),
    lastSeen: toDate(latest),
    userId: latestIdentify?.userId ?? null,
    firstReferrerHost: firstSession?.referrerHost ?? null,
    firstUtmSource: firstSession?.utmSource ?? null,
    firstUtmMedium: firstSession?.utmMedium ?? null,
    firstUtmCampaign: firstSession?.utmCampaign ?? null,
  };
}

/** Pure grouping keeps the session and visitor batch rules testable without a database. */
export function groupBatch(messages: QueueMessage[]): GroupedBatch {
  const sessionGroups = new Map<string, SessionAggregate>();
  for (const group of groupByKey(messages, sessionKey)) {
    sessionGroups.set(`${group.siteId}\u0000${group.sessionId}`, buildSessionAggregate(group));
  }

  const visitors = groupByKey(messages, visitorKey).map((group) =>
    buildVisitorAggregate(group, sessionGroups),
  );

  return { sessions: [...sessionGroups.values()], visitors };
}

function eventInsert(message: QueueMessage) {
  return {
    eventId: message.eventId,
    siteId: message.site,
    sessionId: message.sessionId,
    visitorId: message.visitorId,
    ts: new Date(message.ts),
    type: message.type,
    name: message.name,
    hostname: message.hostname,
    path: message.path,
    title: message.title,
    durationMs: message.durationMs,
    props: message.props,
  };
}

export async function writeBatch(db: BatchDb, messages: QueueMessage[]): Promise<void> {
  if (messages.length === 0) return;

  await db.transaction(async (transaction) => {
    // Use RETURNING to aggregate only rows this transaction inserted; retries then cannot double count.
    const inserted = await transaction
      .insert(events)
      .values(messages.map(eventInsert))
      .onConflictDoNothing({ target: events.eventId })
      .returning({ eventId: events.eventId });
    const insertedIds = new Set(inserted.map(({ eventId }) => eventId));
    const freshMessages = messages.filter((message) => {
      if (!insertedIds.has(message.eventId)) return false;
      insertedIds.delete(message.eventId);
      return true;
    });
    if (freshMessages.length === 0) return;

    const grouped = groupBatch(freshMessages);
    if (grouped.sessions.length > 0) {
      await transaction
        .insert(sessions)
        .values(grouped.sessions)
        .onConflictDoUpdate({
          target: [sessions.siteId, sessions.sessionId],
          set: {
            lastSeen: sql`greatest(${sessions.lastSeen}, excluded.last_seen)`,
            exitPath: sql`coalesce(excluded.exit_path, ${sessions.exitPath})`,
            pageviews: sql`${sessions.pageviews} + excluded.pageviews`,
          },
        });
    }

    if (grouped.visitors.length > 0) {
      await transaction
        .insert(visitors)
        .values(grouped.visitors)
        .onConflictDoUpdate({
          target: [visitors.siteId, visitors.visitorId],
          set: {
            lastSeen: sql`greatest(${visitors.lastSeen}, excluded.last_seen)`,
            userId: sql`coalesce(excluded.user_id, ${visitors.userId})`,
          },
        });
    }
  });
}

export async function consumeQueue(
  batch: MessageBatch<QueueMessage>,
  env: TrackerEnv,
  context: TrackerExecutionContext,
): Promise<void> {
  const db = createDb(env.HYPERDRIVE.connectionString);
  try {
    await writeBatch(db, batch.messages.map(({ body }) => body));
    batch.ackAll();
  } catch (error) {
    const errorName = error instanceof Error ? error.name : "UnknownError";
    console.error("Queue batch write failed", { name: errorName });
    batch.retryAll();
  } finally {
    context.waitUntil(
      db.$client.end().catch((error: unknown) => {
        const errorName = error instanceof Error ? error.name : "UnknownError";
        console.error("Queue database close failed", { name: errorName });
      }),
    );
  }
}
