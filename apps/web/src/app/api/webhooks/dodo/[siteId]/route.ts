import { webhookDeliveries } from "@revtrail/db/schema";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { type DodoWebhookEvent, recordWebhookOnce, verifyDodoWebhook } from "@/lib/dodo";
import { activateDodoIntegration, getDodoWebhookSecret } from "@/lib/revenue/integrations";
import { getRefundFallback, recordRevenue } from "@/lib/revenue/record";

type RouteContext = { params: Promise<{ siteId: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const [{ siteId }, rawBody, db] = await Promise.all([params, request.text(), getDb()]);
  const secret = await getDodoWebhookSecret(db, siteId);
  if (!secret)
    return Response.json({ error: "Dodo integration is not connected." }, { status: 404 });

  let event: DodoWebhookEvent;
  try {
    event = verifyDodoWebhook(rawBody, request.headers, secret);
  } catch {
    return Response.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const webhookId = request.headers.get("webhook-id");
  if (!webhookId) return Response.json({ error: "Missing webhook ID." }, { status: 401 });
  const provider = `dodo:${siteId}`;

  const [alreadyReceived] = await db
    .select({ webhookId: webhookDeliveries.webhookId })
    .from(webhookDeliveries)
    .where(
      and(eq(webhookDeliveries.provider, provider), eq(webhookDeliveries.webhookId, webhookId)),
    )
    .limit(1);
  if (alreadyReceived) {
    await activateDodoIntegration(db, siteId);
    return Response.json({ received: true, duplicate: true });
  }

  try {
    if (event.type === "payment.succeeded") {
      const customer = event.data.customer;
      await recordRevenue(db, {
        siteId,
        ...(typeof event.data.metadata?.revtrail_vid === "string"
          ? { visitorId: event.data.metadata.revtrail_vid }
          : {}),
        amount: event.data.total_amount,
        currency: event.data.currency,
        paymentId: event.data.payment_id,
        kind: "payment",
        occurredAt: eventDate(event.data.created_at, event.timestamp),
        customerId: customer.customer_id,
        customerEmail: customer.email,
      });
    } else if (event.type === "refund.succeeded") {
      const fallback = await getRefundFallback(db, siteId, event.data.payment_id);
      const amount = event.data.amount ?? (!event.data.is_partial ? fallback?.amount : undefined);
      const currency = event.data.currency ?? fallback?.currency;
      if (amount === undefined || amount === null || !currency) {
        return Response.json(
          { error: "Refund event is missing amount or currency." },
          { status: 400 },
        );
      }
      await recordRevenue(db, {
        siteId,
        amount,
        currency,
        paymentId: `refund:${event.data.refund_id}`,
        originalPaymentId: event.data.payment_id,
        kind: "refund",
        occurredAt: eventDate(event.data.created_at, event.timestamp),
      });
    }

    await recordWebhookOnce(db, provider, webhookId);
    await activateDodoIntegration(db, siteId);
  } catch {
    return Response.json({ error: "Could not process this Dodo event." }, { status: 500 });
  }

  return Response.json({ received: true, ignored: !isRevenueEvent(event.type) });
}

function eventDate(primary: string | null | undefined, fallback: string): Date {
  const preferred = primary ? new Date(primary) : null;
  if (preferred && Number.isFinite(preferred.getTime())) return preferred;
  const eventDate = new Date(fallback);
  return Number.isFinite(eventDate.getTime()) ? eventDate : new Date();
}

function isRevenueEvent(type: string): boolean {
  return type === "payment.succeeded" || type === "refund.succeeded";
}
