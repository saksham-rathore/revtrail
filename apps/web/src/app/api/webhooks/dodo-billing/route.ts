import { NextResponse } from "next/server";
import { applyDodoBillingWebhook } from "@/lib/billing/webhooks";
import { getDb } from "@/lib/db";
import { type DodoWebhookEvent, verifyDodoWebhook } from "@/lib/dodo";
import { getEnv } from "@/lib/env";

export async function POST(request: Request) {
  let secret: string | undefined;
  try {
    secret = getEnv().DODO_WEBHOOK_SECRET;
  } catch {
    return NextResponse.json({ error: "Webhook configuration is unavailable." }, { status: 503 });
  }
  if (!secret) {
    return NextResponse.json({ error: "Webhook configuration is unavailable." }, { status: 503 });
  }

  let event: DodoWebhookEvent;
  try {
    event = verifyDodoWebhook(await request.text(), request.headers, secret);
  } catch {
    return NextResponse.json(
      { error: "Invalid Dodo webhook signature or payload." },
      { status: 400 },
    );
  }

  const webhookId = request.headers.get("webhook-id");
  if (!webhookId) return NextResponse.json({ error: "Missing webhook ID." }, { status: 400 });

  try {
    const result = await applyDodoBillingWebhook(await getDb(), event, webhookId);
    return NextResponse.json({ received: true, result }, { status: 200 });
  } catch (error) {
    console.error("Dodo billing webhook processing failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
