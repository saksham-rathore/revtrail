import { eq } from "@revtrail/db";
import { subscriptions } from "@revtrail/db/schema";
import { NextResponse } from "next/server";
import { z } from "zod";
import { changeDodoPlan } from "@/lib/billing/change-plan";
import { getDb } from "@/lib/db";
import { getDodoClient } from "@/lib/dodo";
import { getEnv } from "@/lib/env";
import { requireUser } from "@/lib/site-access";

const changePlanSchema = z.object({ plan: z.enum(["free", "starter", "growth"]) });

export async function POST(request: Request) {
  const user = await requireUser();
  const body = await request.json().catch(() => null);
  const parsed = changePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a valid plan." }, { status: 400 });
  }

  const db = await getDb();
  const [subscription] = await db
    .select({
      plan: subscriptions.plan,
      status: subscriptions.status,
      dodoSubscriptionId: subscriptions.dodoSubscriptionId,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
    })
    .from(subscriptions)
    .where(eq(subscriptions.userId, user.id))
    .limit(1);
  if (!subscription?.dodoSubscriptionId) {
    return NextResponse.json({ error: "No active Dodo subscription was found." }, { status: 409 });
  }
  if (
    subscription.status === "expired" ||
    (subscription.status === "cancelled" && !subscription.cancelAtPeriodEnd) ||
    parsed.data.plan === subscription.plan
  ) {
    return NextResponse.json({ error: "That plan change is not available." }, { status: 409 });
  }

  try {
    const url = await changeDodoPlan(getDodoClient(), {
      subscriptionId: subscription.dodoSubscriptionId,
      currentPlan: subscription.plan,
      targetPlan: parsed.data.plan,
      appUrl: getEnv().NEXT_PUBLIC_APP_URL,
    });
    return NextResponse.json({ url, scheduled: url === null });
  } catch {
    return NextResponse.json(
      { error: "The plan change could not be submitted. Try again or use Manage billing." },
      { status: 503 },
    );
  }
}
