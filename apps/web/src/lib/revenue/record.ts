import { type createDb, lockRevenueAttribution } from "@revtrail/db";
import { events, sessions, sites, visitors } from "@revtrail/db/schema";
import { and, desc, eq, isNull, lte, sql } from "drizzle-orm";

type RevtrailDb = ReturnType<typeof createDb>;

export const UNATTRIBUTED_ID = "unattributed";

export type RevenueKind = "payment" | "refund";

export type RecordRevenueInput = {
  siteId: string;
  visitorId?: string | null;
  amount: number;
  currency: string;
  paymentId: string;
  kind?: RevenueKind;
  occurredAt?: Date;
  originalPaymentId?: string;
  customerId?: string | null;
  customerEmail?: string | null;
};

export type RecordRevenueResult = {
  inserted: boolean;
  visitorId: string;
  sessionId: string;
};

export async function getRefundFallback(
  db: RevtrailDb,
  siteId: string,
  originalPaymentId: string,
): Promise<{ amount: number; currency: string } | null> {
  const [payment] = await db
    .select({ amount: events.revenueAmount, currency: events.currency })
    .from(events)
    .where(
      and(
        eq(events.siteId, siteId),
        eq(events.type, "revenue"),
        eq(events.paymentId, originalPaymentId),
      ),
    )
    .limit(1);
  if (payment?.amount === null || payment?.amount === undefined || !payment.currency) return null;

  const [previousRefunds] = await db
    .select({ amount: sql<number>`COALESCE(SUM(${events.revenueAmount}), 0)::bigint` })
    .from(events)
    .where(
      and(
        eq(events.siteId, siteId),
        eq(events.type, "revenue"),
        sql`${events.props}->>'originalPaymentId' = ${originalPaymentId}`,
      ),
    );

  return {
    amount: Math.max(0, payment.amount + Number(previousRefunds?.amount ?? 0)),
    currency: payment.currency.trim(),
  };
}

/** Store one revenue change and tie it to the latest known session at that time. */
export async function recordRevenue(
  db: RevtrailDb,
  input: RecordRevenueInput,
): Promise<RecordRevenueResult> {
  return db.transaction(async (transaction) => {
    await lockRevenueAttribution(transaction, [input.siteId]);
    return recordRevenueInTransaction(transaction, input);
  });
}

async function recordRevenueInTransaction(
  db: Pick<RevtrailDb, "select" | "insert" | "update">,
  input: RecordRevenueInput,
): Promise<RecordRevenueResult> {
  const kind = input.kind ?? "payment";
  const occurredAt = input.occurredAt ?? new Date();
  const currency = input.currency.toUpperCase();
  const amount = Math.abs(input.amount) * (kind === "refund" ? -1 : 1);
  const requestedVisitorId = normalizeVisitorId(input.visitorId);

  const [site] = await db
    .select({ domain: sites.domain })
    .from(sites)
    .where(eq(sites.id, input.siteId))
    .limit(1);
  if (!site) throw new Error("Revenue site does not exist.");

  let linkedVisitorId = requestedVisitorId;
  let linkedSessionId: string | null = null;
  let eventPath: string | null = null;
  let eventHostname = site.domain;

  if (kind === "refund" && input.originalPaymentId) {
    const [original] = await db
      .select({
        visitorId: events.visitorId,
        sessionId: events.sessionId,
        path: events.path,
        hostname: events.hostname,
      })
      .from(events)
      .where(
        and(
          eq(events.siteId, input.siteId),
          eq(events.type, "revenue"),
          eq(events.paymentId, input.originalPaymentId),
        ),
      )
      .limit(1);
    if (original) {
      linkedVisitorId = original.visitorId;
      linkedSessionId = original.sessionId;
      eventPath = original.path;
      eventHostname = original.hostname;
    }
  }

  if (!linkedSessionId && linkedVisitorId && linkedVisitorId !== UNATTRIBUTED_ID) {
    const [latestSession] = await db
      .select({ sessionId: sessions.sessionId, entryPath: sessions.entryPath })
      .from(sessions)
      .where(
        and(
          eq(sessions.siteId, input.siteId),
          eq(sessions.visitorId, linkedVisitorId),
          lte(sessions.startedAt, occurredAt),
        ),
      )
      .orderBy(desc(sessions.startedAt), desc(sessions.sessionId))
      .limit(1);

    if (latestSession) {
      linkedSessionId = latestSession.sessionId;
      eventPath = latestSession.entryPath;
    }
  }

  if (!linkedVisitorId || !linkedSessionId) {
    linkedVisitorId = UNATTRIBUTED_ID;
    linkedSessionId = UNATTRIBUTED_ID;
    eventPath = "/";
  }

  const customerUserId = normalizeUserId(input.customerEmail) ?? normalizeUserId(input.customerId);
  if (kind === "payment" && requestedVisitorId && customerUserId) {
    await db
      .update(visitors)
      .set({ userId: customerUserId })
      .where(
        and(
          eq(visitors.siteId, input.siteId),
          eq(visitors.visitorId, requestedVisitorId),
          isNull(visitors.userId),
        ),
      );
  }

  const paymentId = input.paymentId.trim();
  if (!paymentId) throw new Error("Revenue payment ID is required.");

  const [inserted] = await db
    .insert(events)
    .values({
      eventId: crypto.randomUUID(),
      siteId: input.siteId,
      sessionId: linkedSessionId,
      visitorId: linkedVisitorId,
      ts: occurredAt,
      type: "revenue",
      hostname: eventHostname,
      path: eventPath ?? "/",
      props: {
        kind,
        ...(kind === "refund" && input.originalPaymentId
          ? { originalPaymentId: input.originalPaymentId }
          : {}),
      },
      revenueAmount: amount,
      currency,
      paymentId,
      pendingAttributionVisitorId:
        !input.originalPaymentId && linkedSessionId === UNATTRIBUTED_ID ? requestedVisitorId : null,
    })
    .onConflictDoNothing({ target: [events.siteId, events.paymentId] })
    .returning({ id: events.id });

  if (kind === "payment" && inserted) {
    await db
      .update(events)
      .set({
        visitorId: linkedVisitorId,
        sessionId: linkedSessionId,
        hostname: eventHostname,
        path: eventPath ?? "/",
      })
      .where(
        and(
          eq(events.siteId, input.siteId),
          eq(events.type, "revenue"),
          sql`${events.props}->>'originalPaymentId' = ${paymentId}`,
        ),
      );
  }

  return {
    inserted: inserted !== undefined,
    visitorId: linkedVisitorId,
    sessionId: linkedSessionId,
  };
}

function normalizeVisitorId(value: string | null | undefined): string | null {
  const visitorId = value?.trim();
  if (!visitorId || visitorId === UNATTRIBUTED_ID || visitorId.length > 128) return null;
  return visitorId;
}

function normalizeUserId(value: string | null | undefined): string | null {
  const userId = value?.trim();
  if (!userId || userId.length > 255) return null;
  return userId;
}
