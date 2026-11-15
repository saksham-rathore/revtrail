import { z } from "zod";
import { assertKeyCanAccessSite, verifyApiKey } from "@/lib/api-keys";
import { getDb } from "@/lib/db";
import { recordCustomEvents, SiteEventLimitError } from "@/lib/server-events/record";

const propsSchema = z
  .record(z.string(), z.union([z.string().trim().max(200), z.number().finite(), z.boolean()]))
  .superRefine((props, context) => {
    const keys = Object.keys(props);
    if (keys.length > 20) {
      context.addIssue({
        code: "custom",
        message: "Event properties may contain at most 20 keys.",
      });
    }

    const normalizedKeys = new Set<string>();
    for (const key of keys) {
      const normalized = key.trim();
      if (!normalized || normalized.length > 64) {
        context.addIssue({ code: "custom", message: "Property keys must be 1 to 64 characters." });
      }
      if (normalizedKeys.has(normalized)) {
        context.addIssue({
          code: "custom",
          message: "Property keys must be unique after trimming.",
        });
      }
      normalizedKeys.add(normalized);
    }
  })
  .transform((props) =>
    Object.fromEntries(
      Object.entries(props).map(([key, value]) => [
        key.trim(),
        typeof value === "string" ? value.trim() : value,
      ]),
    ),
  );

const eventSchema = z
  .object({
    siteId: z.string().trim().min(1).max(255),
    name: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .regex(/^[\w .:-]+$/),
    props: propsSchema.optional(),
    visitorId: z.string().trim().min(1).max(128).optional(),
    userId: z.string().trim().min(1).max(128).optional(),
    occurredAt: z.iso.datetime({ offset: true }).optional(),
    eventId: z.uuid().optional(),
  })
  .refine((event) => event.visitorId !== undefined || event.userId !== undefined, {
    message: "Provide visitorId or userId.",
  });

const requestSchema = z.union([
  eventSchema,
  z.object({ events: z.array(eventSchema).min(1).max(100) }),
]);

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

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid event request." }, { status: 400 });

  const isBatch = "events" in parsed.data;
  const requestedEvents = "events" in parsed.data ? parsed.data.events : [parsed.data];
  const now = new Date();
  if (requestedEvents.some((event) => !isAllowedOccurredAt(event.occurredAt, now))) {
    return Response.json(
      {
        error:
          "occurredAt must be within the past 7 days and no more than 5 minutes in the future.",
      },
      { status: 400 },
    );
  }

  const siteIds = [...new Set(requestedEvents.map((event) => event.siteId))];
  for (const siteId of siteIds) {
    if (!(await assertKeyCanAccessSite(db, key, siteId))) {
      return Response.json({ error: "API key cannot access this site." }, { status: 403 });
    }
  }

  try {
    const results = await recordCustomEvents(
      db,
      requestedEvents.map((event) => ({
        siteId: event.siteId,
        name: event.name,
        ...(event.props ? { props: event.props } : {}),
        ...(event.visitorId ? { visitorId: event.visitorId } : {}),
        ...(event.userId ? { userId: event.userId } : {}),
        ...(event.occurredAt ? { occurredAt: new Date(event.occurredAt) } : {}),
        ...(event.eventId ? { eventId: event.eventId } : {}),
      })),
      now,
    );

    if (!isBatch) {
      const [result] = results;
      if (!result) throw new Error("Custom event write returned no result.");
      return Response.json(
        { received: true, duplicate: !result.inserted, eventId: result.eventId },
        { status: result.inserted ? 201 : 200 },
      );
    }

    return Response.json(
      {
        received: true,
        results: results.map(({ eventId, inserted }) => ({ eventId, duplicate: !inserted })),
      },
      { status: results.some((result) => result.inserted) ? 201 : 200 },
    );
  } catch (error) {
    if (error instanceof SiteEventLimitError)
      return Response.json({ error: error.message }, { status: 402 });
    return Response.json({ error: "Could not record custom events." }, { status: 500 });
  }
}

function isAllowedOccurredAt(value: string | undefined, now: Date): boolean {
  if (value === undefined) return true;
  const time = new Date(value).getTime();
  return time >= now.getTime() - 7 * 24 * 60 * 60 * 1_000 && time <= now.getTime() + 5 * 60 * 1_000;
}
