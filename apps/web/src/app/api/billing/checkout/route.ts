import { NextResponse } from "next/server";
import { z } from "zod";
import { createBillingCheckout } from "@/lib/billing/checkout";
import { getDodoClient } from "@/lib/dodo";
import { getEnv } from "@/lib/env";
import { requireUser } from "@/lib/site-access";

const checkoutSchema = z.object({ plan: z.enum(["starter", "growth"]) });

export async function POST(request: Request) {
  const user = await requireUser();
  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a paid plan to continue." }, { status: 400 });
  }

  try {
    const url = await createBillingCheckout(getDodoClient(), {
      plan: parsed.data.plan,
      userId: user.id,
      email: user.email,
      name: user.name,
      appUrl: getEnv().NEXT_PUBLIC_APP_URL,
    });
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json(
      { error: "Checkout could not be started. Check your billing configuration and try again." },
      { status: 503 },
    );
  }
}
