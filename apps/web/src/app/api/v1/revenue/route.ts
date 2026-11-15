import { z } from "zod";
import { assertKeyCanAccessSite, verifyApiKey } from "@/lib/api-keys";
import { getDb } from "@/lib/db";
import { recordRevenue } from "@/lib/revenue/record";

const isoCurrencyCodes = new Set(Intl.supportedValuesOf("currency"));
const revenueRequestSchema = z.object({
  siteId: z.string().trim().min(1).max(255),
  visitorId: z.string().trim().min(1).max(128).optional(),
  amount: z.number().int().safe(),
  currency: z
    .string()
    .refine((value) => isoCurrencyCodes.has(value), "Expected an ISO 4217 currency code."),
  paymentId: z.string().trim().min(1).max(255),
  kind: z.enum(["payment", "refund"]).optional(),
  occurredAt: z.iso.datetime({ offset: true }).optional(),
});

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization) return Response.json({ error: "Bearer API key required." }, { status: 401 });

  const db = await getDb();
  const key = await verifyApiKey(db, authorization);
  if (!key) return Response.json({ error: "Invalid API key." }, { status: 401 });
  if (key.scope !== "write") {
    return Response.json({ error: "This API key does not have write scope." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = revenueRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid revenue request." }, { status: 400 });

  const input = parsed.data;
  if (!(await assertKeyCanAccessSite(db, key, input.siteId))) {
    return Response.json({ error: "API key cannot access this site." }, { status: 403 });
  }

  try {
    const result = await recordRevenue(db, {
      siteId: input.siteId,
      ...(input.visitorId ? { visitorId: input.visitorId } : {}),
      amount: input.amount,
      currency: input.currency,
      kind: input.kind ?? "payment",
      paymentId: input.kind === "refund" ? `refund:${input.paymentId}` : input.paymentId,
      ...(input.occurredAt ? { occurredAt: new Date(input.occurredAt) } : {}),
    });
    return Response.json(
      { received: true, duplicate: !result.inserted },
      { status: result.inserted ? 201 : 200 },
    );
  } catch {
    return Response.json({ error: "Could not record revenue." }, { status: 500 });
  }
}
