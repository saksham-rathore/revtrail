import type { createDb } from "@revtrail/db";
import { webhookDeliveries } from "@revtrail/db/schema";
import DodoPayments from "dodopayments";
import type {
  PaymentFailedWebhookEvent,
  PaymentSucceededWebhookEvent,
  RefundSucceededWebhookEvent,
  SubscriptionActiveWebhookEvent,
  SubscriptionCancelledWebhookEvent,
  SubscriptionExpiredWebhookEvent,
  SubscriptionOnHoldWebhookEvent,
  SubscriptionPlanChangedWebhookEvent,
  SubscriptionRenewedWebhookEvent,
  UnwrapWebhookEvent,
} from "dodopayments/resources/webhooks/webhooks";
import { Webhook, type WebhookUnbrandedRequiredHeaders } from "standardwebhooks";
import { getEnv } from "@/lib/env";

type RevtrailDb = ReturnType<typeof createDb>;

export type DodoWebhookEvent = UnwrapWebhookEvent;
export type DodoPaymentSucceededEvent = PaymentSucceededWebhookEvent;
export type DodoPaymentFailedEvent = PaymentFailedWebhookEvent;
export type DodoRefundSucceededEvent = RefundSucceededWebhookEvent;
export type DodoSubscriptionActiveEvent = SubscriptionActiveWebhookEvent;
export type DodoSubscriptionRenewedEvent = SubscriptionRenewedWebhookEvent;
export type DodoSubscriptionOnHoldEvent = SubscriptionOnHoldWebhookEvent;
export type DodoSubscriptionCancelledEvent = SubscriptionCancelledWebhookEvent;
export type DodoSubscriptionExpiredEvent = SubscriptionExpiredWebhookEvent;
export type DodoSubscriptionPlanChangedEvent = SubscriptionPlanChangedWebhookEvent;

export type DodoHandledWebhookEvent =
  | PaymentSucceededWebhookEvent
  | PaymentFailedWebhookEvent
  | RefundSucceededWebhookEvent
  | SubscriptionActiveWebhookEvent
  | SubscriptionRenewedWebhookEvent
  | SubscriptionOnHoldWebhookEvent
  | SubscriptionCancelledWebhookEvent
  | SubscriptionExpiredWebhookEvent
  | SubscriptionPlanChangedWebhookEvent;

export type DodoWebhookEventType = DodoWebhookEvent["type"];

export type DodoWebhookHeaders = Headers | WebhookUnbrandedRequiredHeaders | Record<string, string>;

export function getDodoClient(): DodoPayments {
  const env = getEnv();
  if (!env.DODO_API_KEY) throw new Error("DODO_API_KEY is not configured.");

  return new DodoPayments({
    bearerToken: env.DODO_API_KEY,
    environment: env.DODO_ENVIRONMENT,
  });
}

export function verifyDodoWebhook(
  rawBody: string,
  headers: DodoWebhookHeaders,
  secret: string,
): DodoWebhookEvent {
  const verifiedPayload = new Webhook(secret).verify(rawBody, normalizeHeaders(headers));
  if (!isRecord(verifiedPayload)) throw new Error("Dodo webhook payload must be an object.");
  if (
    typeof verifiedPayload.business_id !== "string" ||
    typeof verifiedPayload.timestamp !== "string" ||
    !isRecord(verifiedPayload.data)
  ) {
    throw new Error("Dodo webhook payload is missing required fields.");
  }
  if (typeof verifiedPayload.type !== "string")
    throw new Error("Dodo webhook payload has no event type.");

  return verifiedPayload as unknown as DodoWebhookEvent;
}

/** Call after processing succeeds, or within the same transaction as the event writes. */
export async function recordWebhookOnce(
  db: RevtrailDb,
  provider: string,
  webhookId: string,
): Promise<boolean> {
  if (!provider.trim()) throw new Error("Webhook provider is required.");
  if (!webhookId.trim()) throw new Error("Webhook ID is required.");

  const [inserted] = await db
    .insert(webhookDeliveries)
    .values({ provider, webhookId })
    .onConflictDoNothing()
    .returning({ webhookId: webhookDeliveries.webhookId });

  return inserted !== undefined;
}

function normalizeHeaders(headers: DodoWebhookHeaders): WebhookUnbrandedRequiredHeaders {
  const getHeader = (name: keyof WebhookUnbrandedRequiredHeaders) => {
    const value =
      typeof Headers !== "undefined" && headers instanceof Headers
        ? headers.get(name)
        : Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1];
    if (!value) throw new Error(`Missing required webhook header: ${name}`);
    return value;
  };

  return {
    "webhook-id": getHeader("webhook-id"),
    "webhook-timestamp": getHeader("webhook-timestamp"),
    "webhook-signature": getHeader("webhook-signature"),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
