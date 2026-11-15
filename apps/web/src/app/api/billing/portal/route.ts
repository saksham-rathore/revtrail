import { eq } from "@revtrail/db";
import { subscriptions } from "@revtrail/db/schema";
import { NextResponse } from "next/server";
import { createBillingPortalSession } from "@/lib/billing/portal";
import { getDb } from "@/lib/db";
import { getDodoClient } from "@/lib/dodo";
import { getEnv } from "@/lib/env";
import { requireUser } from "@/lib/site-access";

export async function POST() {
  const user = await requireUser();
  const [subscription] = await (await getDb())
    .select({ customerId: subscriptions.dodoCustomerId })
    .from(subscriptions)
    .where(eq(subscriptions.userId, user.id))
    .limit(1);

  if (!subscription?.customerId) {
    return NextResponse.json(
      { error: "A Dodo customer account is not linked yet. Complete a plan checkout first." },
      { status: 409 },
    );
  }

  try {
    const url = await createBillingPortalSession(getDodoClient(), {
      customerId: subscription.customerId,
      appUrl: getEnv().NEXT_PUBLIC_APP_URL,
    });
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json(
      { error: "The billing portal could not be opened. Try again in a moment." },
      { status: 503 },
    );
  }
}
