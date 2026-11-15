import { events, sites, usageMonthly } from "@revtrail/db/schema";
import { insertSession, insertSite, insertUser, insertVisitor } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDb } = vi.hoisted(() => ({ mockGetDb: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: mockGetDb }));

import { POST } from "@/app/api/v1/events/route";
import { createApiKey } from "@/lib/api-keys";

describe("POST /api/v1/events", () => {
  let testDb: Awaited<ReturnType<typeof createPglite>>;
  let writeKey: string;
  let readKey: string;
  let scopedKey: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    testDb = await createPglite();
    await insertUser(testDb.db, "events_api_owner");
    await insertUser(testDb.db, "events_api_other");
    await insertSite(testDb.db, {
      id: "site_events",
      ownerId: "events_api_owner",
      domain: "events.example.test",
    });
    await insertSite(testDb.db, { id: "site_events_other", ownerId: "events_api_owner" });
    await insertSite(testDb.db, { id: "site_events_foreign", ownerId: "events_api_other" });
    writeKey = (
      await createApiKey(testDb.db, {
        userId: "events_api_owner",
        name: "Write key",
        scope: "write",
      })
    ).key;
    readKey = (
      await createApiKey(testDb.db, { userId: "events_api_owner", name: "Read key", scope: "read" })
    ).key;
    scopedKey = (
      await createApiKey(testDb.db, {
        userId: "events_api_owner",
        name: "Scoped key",
        scope: "write",
        siteIds: ["site_events"],
      })
    ).key;
    mockGetDb.mockResolvedValue(testDb.db);
  });

  afterEach(async () => {
    await testDb.close();
  });

  it("requires a valid bearer key with write scope and access to every requested site", async () => {
    expect((await POST(apiRequest(null, event()))).status).toBe(401);
    expect((await POST(apiRequest("rt_live_invalid", event()))).status).toBe(401);
    expect((await POST(apiRequest(readKey, event()))).status).toBe(403);
    expect((await POST(apiRequest(scopedKey, event({ siteId: "site_events_other" })))).status).toBe(
      403,
    );
    expect(
      (await POST(apiRequest(writeKey, event({ siteId: "site_events_foreign" })))).status,
    ).toBe(403);
    expect(
      (
        await POST(
          apiRequest(writeKey, {
            events: [event(), event({ siteId: "site_events_foreign" })],
          }),
        )
      ).status,
    ).toBe(403);
  });

  it("validates event names, property limits, identity, IDs, timestamps, and batch size", async () => {
    expect((await POST(apiRequest(writeKey, event({ name: "bad<script>" })))).status).toBe(400);
    expect((await POST(apiRequest(writeKey, event({ name: "x".repeat(65) })))).status).toBe(400);
    expect(
      (await POST(apiRequest(writeKey, event({ visitorId: undefined, userId: undefined })))).status,
    ).toBe(400);
    expect((await POST(apiRequest(writeKey, event({ eventId: "not-a-uuid" })))).status).toBe(400);
    expect((await POST(apiRequest(writeKey, event({ props: tooManyProperties() })))).status).toBe(
      400,
    );
    expect(
      (await POST(apiRequest(writeKey, event({ props: { ["k".repeat(65)]: true } })))).status,
    ).toBe(400);
    expect(
      (await POST(apiRequest(writeKey, event({ props: { value: "v".repeat(201) } })))).status,
    ).toBe(400);

    const now = Date.now();
    expect(
      (
        await POST(
          apiRequest(
            writeKey,
            event({ occurredAt: new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString() }),
          ),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await POST(
          apiRequest(writeKey, event({ occurredAt: new Date(now + 6 * 60 * 1000).toISOString() })),
        )
      ).status,
    ).toBe(400);
    expect(
      (await POST(apiRequest(writeKey, { events: Array.from({ length: 101 }, () => event()) })))
        .status,
    ).toBe(400);
  });

  it("inserts an event once and returns 200 for a repeated event ID", async () => {
    const input = event({
      eventId: "35b4b99c-c808-4c96-80ef-b4f25325002e",
      props: { source: "backend" },
    });
    const created = await POST(apiRequest(writeKey, input));
    const duplicate = await POST(apiRequest(writeKey, input));

    expect(created.status).toBe(201);
    expect(duplicate.status).toBe(200);
    await expect(created.json()).resolves.toMatchObject({ received: true, duplicate: false });
    await expect(duplicate.json()).resolves.toMatchObject({ received: true, duplicate: true });
    const stored = await testDb.db.select().from(events).where(eq(events.type, "custom"));
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      siteId: "site_events",
      visitorId: "unattributed",
      sessionId: "unattributed",
      hostname: "events.example.test",
      path: "/",
      name: "signup",
      props: { source: "backend" },
    });
  });

  it("resolves a user to the most recent visitor and links the latest session before occurredAt", async () => {
    const now = new Date();
    await insertVisitor(testDb.db, {
      siteId: "site_events",
      visitorId: "visitor_older",
      userId: "user_123",
      lastSeen: new Date(now.getTime() - 2 * 60 * 60 * 1000),
    });
    await insertVisitor(testDb.db, {
      siteId: "site_events",
      visitorId: "visitor_latest",
      userId: "user_123",
      lastSeen: new Date(now.getTime() - 60 * 60 * 1000),
    });
    await insertSession(testDb.db, {
      siteId: "site_events",
      sessionId: "session_older",
      visitorId: "visitor_older",
      startedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      entryPath: "/older",
    });
    await insertSession(testDb.db, {
      siteId: "site_events",
      sessionId: "session_latest_before",
      visitorId: "visitor_latest",
      startedAt: new Date(now.getTime() - 60 * 60 * 1000),
      entryPath: "/latest-before",
    });
    await insertSession(testDb.db, {
      siteId: "site_events",
      sessionId: "session_after_event",
      visitorId: "visitor_latest",
      startedAt: new Date(now.getTime() - 15 * 60 * 1000),
      entryPath: "/after-event",
    });

    const response = await POST(
      apiRequest(
        writeKey,
        event({
          userId: "user_123",
          visitorId: undefined,
          occurredAt: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
        }),
      ),
    );

    expect(response.status).toBe(201);
    const [stored] = await testDb.db.select().from(events).where(eq(events.type, "custom"));
    expect(stored).toMatchObject({
      visitorId: "visitor_latest",
      sessionId: "session_latest_before",
      hostname: "events.example.test",
      path: "/latest-before",
    });
  });

  it("stores batches in one request and increments current UTC monthly usage for new rows only", async () => {
    const response = await POST(
      apiRequest(writeKey, {
        events: [
          event({ eventId: "b7e56c8f-1f96-4086-ad3e-1e88a3313907", name: "signup" }),
          event({
            eventId: "a08457b5-9fee-42df-90d2-4cbf5035f73f",
            name: "report created",
            userId: "missing_user",
            visitorId: undefined,
          }),
          event({ eventId: "b7e56c8f-1f96-4086-ad3e-1e88a3313907", name: "signup" }),
        ],
      }),
    );
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      received: true,
      results: [{ duplicate: false }, { duplicate: false }, { duplicate: true }],
    });

    const duplicate = await POST(
      apiRequest(writeKey, {
        events: [
          event({ eventId: "b7e56c8f-1f96-4086-ad3e-1e88a3313907", name: "signup" }),
          event({
            eventId: "a08457b5-9fee-42df-90d2-4cbf5035f73f",
            name: "report created",
            userId: "missing_user",
            visitorId: undefined,
          }),
          event({ eventId: "b7e56c8f-1f96-4086-ad3e-1e88a3313907", name: "signup" }),
        ],
      }),
    );
    expect(duplicate.status).toBe(200);
    await expect(duplicate.json()).resolves.toMatchObject({
      results: [{ duplicate: true }, { duplicate: true }, { duplicate: true }],
    });

    const now = new Date();
    const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const [usage] = await testDb.db
      .select({ events: usageMonthly.events })
      .from(usageMonthly)
      .where(and(eq(usageMonthly.siteId, "site_events"), eq(usageMonthly.month, month)));
    expect(usage?.events).toBe(2);
    const stored = await testDb.db.select().from(events).where(eq(events.type, "custom"));
    expect(stored).toHaveLength(2);
    expect(
      stored.every(
        (row) =>
          row.visitorId === "unattributed" && row.sessionId === "unattributed" && row.path === "/",
      ),
    ).toBe(true);
  });

  it("returns 402 and rolls back new events when the site is over its current-month limit", async () => {
    const now = new Date();
    await testDb.db
      .update(sites)
      .set({ overLimitAt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) })
      .where(eq(sites.id, "site_events"));

    const response = await POST(apiRequest(writeKey, event()));

    expect(response.status).toBe(402);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringContaining("event limit for the current month"),
    });
    expect(await testDb.db.select().from(events).where(eq(events.type, "custom"))).toHaveLength(0);
    expect(
      await testDb.db.select().from(usageMonthly).where(eq(usageMonthly.siteId, "site_events")),
    ).toHaveLength(0);
  });

  it("allows a duplicate retry when the site becomes over limit after the original event", async () => {
    const input = event({ eventId: "6755a8e3-f282-4999-abba-f240e0c0536c" });
    expect((await POST(apiRequest(writeKey, input))).status).toBe(201);
    const now = new Date();
    await testDb.db
      .update(sites)
      .set({ overLimitAt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) })
      .where(eq(sites.id, "site_events"));

    const retry = await POST(apiRequest(writeKey, input));

    expect(retry.status).toBe(200);
  });
});

function event(overrides: Record<string, unknown> = {}) {
  return {
    siteId: "site_events",
    name: "signup",
    visitorId: "visitor_missing",
    ...overrides,
  };
}

function tooManyProperties(): Record<string, boolean> {
  return Object.fromEntries(Array.from({ length: 21 }, (_, index) => [`key_${index}`, true]));
}

function apiRequest(key: string | null, data: unknown) {
  return new Request("https://revtrail.test/api/v1/events", {
    method: "POST",
    headers: {
      ...(key ? { authorization: `Bearer ${key}` } : {}),
      "content-type": "application/json",
    },
    body: JSON.stringify(data),
  });
}
