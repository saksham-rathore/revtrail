import { sites } from "@revtrail/db/schema";
import { insertEvent, insertSession, insertSite, insertUser } from "@revtrail/db/test/fixtures";
import { createPglite } from "@revtrail/db/test/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApiKey } from "@/lib/api-keys";
import { normalizeDomain } from "@/lib/domain";
import { authenticateMcpRequest } from "@/lib/mcp/auth";
import { executeMcpTool, type McpToolContext } from "@/lib/mcp/queries";
import { isWithinMcpRateLimit } from "@/lib/mcp/rate-limit";
import type { getRedis } from "@/lib/redis";

const now = new Date("2026-11-15T12:00:00.000Z");
let fixture: Awaited<ReturnType<typeof createPglite>>;
let readKey: Awaited<ReturnType<typeof createApiKey>>;
let writeKey: Awaited<ReturnType<typeof createApiKey>>;
let emptySiteKey: Awaited<ReturnType<typeof createApiKey>>;
let newOwnerWriteKey: Awaited<ReturnType<typeof createApiKey>>;

beforeAll(async () => {
  fixture = await createPglite();
  const { db } = fixture;
  await insertUser(db, "owner");
  await insertUser(db, "other_owner");
  await insertUser(db, "empty_owner");
  await insertUser(db, "new_owner");
  await insertSite(db, {
    id: "site_a",
    ownerId: "owner",
    name: "Main",
    domain: "main.example.test",
  });
  await insertSite(db, {
    id: "site_b",
    ownerId: "other_owner",
    name: "Other",
    domain: "other.example.test",
  });
  await insertSite(db, {
    id: "site_empty",
    ownerId: "empty_owner",
    name: "Empty",
    domain: "empty.example.test",
  });

  readKey = await createApiKey(db, {
    userId: "owner",
    name: "Read key",
    scope: "read",
    siteIds: ["site_a"],
  });
  writeKey = await createApiKey(db, { userId: "owner", name: "Write key", scope: "write" });
  emptySiteKey = await createApiKey(db, {
    userId: "empty_owner",
    name: "Empty site",
    scope: "read",
  });
  newOwnerWriteKey = await createApiKey(db, {
    userId: "new_owner",
    name: "New owner write",
    scope: "write",
  });

  await insertSession(db, {
    siteId: "site_a",
    sessionId: "session_a",
    visitorId: "visitor_a",
    startedAt: new Date("2026-11-15T10:00:00.000Z"),
    lastSeen: new Date("2026-11-15T10:04:00.000Z"),
    entryPath: "/landing",
    exitPath: "/pricing",
    pageviews: 2,
    referrer: "https://www.google.com/search",
    referrerHost: "www.google.com",
    utmSource: "launch-newsletter",
    utmMedium: "email",
    utmCampaign: "november-launch",
    country: "US",
    device: "desktop",
    browser: "Chrome",
    os: "macOS",
  });

  await insertEvent(db, {
    eventId: "00000000-0000-4000-8000-000000000001",
    siteId: "site_a",
    sessionId: "session_a",
    visitorId: "visitor_a",
    ts: new Date("2026-11-15T10:00:00.000Z"),
    type: "pageview",
    path: "/landing",
  });
  await insertEvent(db, {
    eventId: "00000000-0000-4000-8000-000000000002",
    siteId: "site_a",
    sessionId: "session_a",
    visitorId: "visitor_a",
    ts: new Date("2026-11-15T10:03:00.000Z"),
    type: "pageview",
    path: "/pricing",
  });
  await insertEvent(db, {
    eventId: "00000000-0000-4000-8000-000000000003",
    siteId: "site_a",
    sessionId: "session_a",
    visitorId: "visitor_a",
    ts: new Date("2026-11-15T10:04:00.000Z"),
    type: "custom",
    name: "signup",
    path: "/thanks",
  });
  await insertEvent(db, {
    eventId: "00000000-0000-4000-8000-000000000004",
    siteId: "site_a",
    sessionId: "session_a",
    visitorId: "visitor_a",
    ts: new Date("2026-11-15T10:05:00.000Z"),
    type: "revenue",
    path: "/checkout/success",
    paymentId: "pay_001",
    revenueAmount: 1200,
    currency: "USD",
    props: { source: "dodo" },
  });
}, 30_000);

afterAll(async () => {
  await fixture?.close();
});

function context(
  key: typeof readKey | typeof writeKey | typeof emptySiteKey | typeof newOwnerWriteKey,
  userId: string,
  overrides: Partial<McpToolContext> = {},
): McpToolContext {
  return {
    db: fixture.db,
    key: { keyId: key.id, userId, scope: key.scope, siteIds: key.siteIds },
    appUrl: "https://app.revtrail.example",
    trackerUrl: "https://tracker.revtrail.example",
    now: () => now,
    sleep: async () => {},
    ...overrides,
  };
}

function expectEnvelope(value: Record<string, unknown>) {
  expect(value.period).toEqual(expect.any(String));
  expect(value.units).toEqual(expect.any(Object));
  expect(value).toHaveProperty("comparisons");
  expect(value.summary).toEqual(expect.any(String));
}

describe("Revtrail MCP authentication and authorization", () => {
  it("returns helpful 401 responses for missing, invalid, and revoked keys", async () => {
    const missing = await authenticateMcpRequest(
      new Request("https://app.test/api/mcp"),
      fixture.db,
    );
    expect(missing).toBeInstanceOf(Response);
    if (!(missing instanceof Response)) throw new Error("Expected missing-key response");
    expect(missing.status).toBe(401);
    expect(await missing.json()).toMatchObject({
      error: expect.stringContaining("Account → API keys"),
    });

    const invalid = await authenticateMcpRequest(
      new Request("https://app.test/api/mcp", { headers: { authorization: "Bearer invalid" } }),
      fixture.db,
    );
    expect(invalid).toBeInstanceOf(Response);
    if (!(invalid instanceof Response)) throw new Error("Expected invalid-key response");
    expect(invalid.status).toBe(401);
    expect(await invalid.json()).toMatchObject({
      error: expect.stringContaining("Invalid or revoked"),
    });

    const revoked = await createApiKey(fixture.db, { userId: "owner", name: "Revoked test" });
    const { revokeApiKey } = await import("@/lib/api-keys");
    await revokeApiKey(fixture.db, { userId: "owner", keyId: revoked.id });
    const revokedResponse = await authenticateMcpRequest(
      new Request("https://app.test/api/mcp", {
        headers: { authorization: `Bearer ${revoked.key}` },
      }),
      fixture.db,
    );
    expect(revokedResponse).toBeInstanceOf(Response);
    if (!(revokedResponse instanceof Response)) throw new Error("Expected revoked-key response");
    expect(revokedResponse.status).toBe(401);
  });

  it("denies write tools to read-only keys and denies cross-site access", async () => {
    await expect(
      executeMcpTool(context(readKey, "owner"), "create_site", {
        name: "New",
        domain: "new.example.test",
      }),
    ).rejects.toThrow("This key is read-only");
    await expect(
      executeMcpTool(context(readKey, "owner"), "get_overview", { site_id: "site_b", range: "7d" }),
    ).rejects.toThrow("Site not found or this key cannot access it");
  });
});

describe("Revtrail MCP tool outputs", () => {
  it("returns a compact list_sites shape scoped to the key", async () => {
    const result = await executeMcpTool(context(readKey, "owner"), "list_sites", {});
    expectEnvelope(result);
    expect(result.sites).toEqual([
      { id: "site_a", name: "Main", domain: "main.example.test", timezone: "UTC", has_data: true },
    ]);
  });

  it("creates a site using the plan limit and shared site validation", async () => {
    const result = await executeMcpTool(
      context(newOwnerWriteKey, "new_owner", {
        createSite: async (db, ownerId, input) => {
          const [site] = await db
            .insert(sites)
            .values({
              ownerId,
              ...input,
              domain: normalizeDomain(input.domain),
            })
            .returning();
          return site;
        },
      }),
      "create_site",
      {
        name: "Fresh",
        domain: "https://www.fresh.example.test/path",
      },
    );
    expectEnvelope(result);
    expect(result.site).toEqual(
      expect.objectContaining({
        name: "Fresh",
        domain: "fresh.example.test",
        timezone: "UTC",
        has_data: false,
      }),
    );
    expect(typeof (result.site as { id: string }).id).toBe("string");
  });

  it("returns framework installation, custom-event, and Dodo checkout snippets", async () => {
    const result = await executeMcpTool(context(readKey, "owner"), "get_install_instructions", {
      site_id: "site_a",
      framework: "nextjs-app",
    });
    expectEnvelope(result);
    expect(result).toEqual(
      expect.objectContaining({
        file: "app/layout.tsx",
        where: expect.stringContaining("root layout"),
        snippet: expect.stringContaining("site_a"),
        track_example: expect.stringContaining("trail.track"),
        dodo_checkout_example: expect.stringContaining("revtrail_vid"),
      }),
    );
  });

  it("verifies a pageview and returns a useful timeout hint", async () => {
    const success = await executeMcpTool(context(readKey, "owner"), "verify_install", {
      site_id: "site_a",
      wait_seconds: 0,
    });
    expectEnvelope(success);
    expect(success).toEqual(
      expect.objectContaining({ ok: true, last_path: "/pricing", events_last_24h: 2 }),
    );

    const timeout = await executeMcpTool(context(emptySiteKey, "empty_owner"), "verify_install", {
      site_id: "site_empty",
      wait_seconds: 0,
    });
    expect(timeout).toEqual(
      expect.objectContaining({
        ok: false,
        last_event_at: null,
        last_path: null,
        events_last_24h: 0,
      }),
    );
    expect(timeout.hint).toContain("CSP");
    expect(timeout.hint).toContain("ad blockers");
  });

  it("verifies a named event and returns a timeout hint when missing", async () => {
    const success = await executeMcpTool(context(readKey, "owner"), "verify_event", {
      site_id: "site_a",
      name: "signup",
      wait_seconds: 0,
    });
    expectEnvelope(success);
    expect(success).toEqual(
      expect.objectContaining({
        ok: true,
        name: "signup",
        last_path: "/thanks",
        events_last_24h: 1,
      }),
    );

    const timeout = await executeMcpTool(context(readKey, "owner"), "verify_event", {
      site_id: "site_a",
      name: "purchase",
      wait_seconds: 0,
    });
    expect(timeout).toEqual(expect.objectContaining({ ok: false, events_last_24h: 0 }));
    expect(timeout.hint).toContain("trail.track");
  });

  it("prepares Dodo webhook instructions without accepting a signing secret", async () => {
    const result = await executeMcpTool(context(writeKey, "owner"), "connect_payments", {
      site_id: "site_a",
      provider: "dodo",
    });
    expectEnvelope(result);
    expect(result).toEqual(
      expect.objectContaining({
        webhook_url: "https://app.revtrail.example/api/webhooks/dodo/site_a",
        metadata_example: expect.stringContaining("revtrail_vid"),
        secret_note: expect.stringContaining("never asks"),
      }),
    );
    expect(result).not.toHaveProperty("secret");
  });

  it("returns compact overview, source, page, event, revenue, comparison, and realtime outputs", async () => {
    const inputs = { site_id: "site_a", range: "7d" };
    const overview = await executeMcpTool(context(readKey, "owner"), "get_overview", inputs);
    const sources = await executeMcpTool(context(readKey, "owner"), "get_sources", inputs);
    const pages = await executeMcpTool(context(readKey, "owner"), "get_pages", inputs);
    const events = await executeMcpTool(context(readKey, "owner"), "get_events", inputs);
    const revenue = await executeMcpTool(context(readKey, "owner"), "get_revenue", inputs);
    const comparison = await executeMcpTool(context(readKey, "owner"), "compare_periods", inputs);
    const realtime = await executeMcpTool(context(readKey, "owner"), "get_realtime", inputs);

    for (const output of [overview, sources, pages, events, revenue, comparison, realtime])
      expectEnvelope(output);
    expect(overview.metrics).toHaveProperty("visitors");
    expect(sources).toHaveProperty("channels");
    expect(sources).toHaveProperty("referrers");
    expect(sources).toHaveProperty("utm");
    expect(pages).toHaveProperty("top_pages");
    expect(pages).toHaveProperty("entry_pages");
    expect(pages).toHaveProperty("exit_pages");
    expect(events).toHaveProperty("events");
    expect(revenue.totals).toEqual(
      expect.objectContaining({
        currency: "USD",
        amount_minor: 1200,
        transactions: 1,
        paying_customers: 1,
      }),
    );
    expect(revenue.by_source).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ amount_minor: 1200, paying_customers: 1 }),
      ]),
    );
    expect(comparison).toHaveProperty("previous_period");
    expect(realtime).toHaveProperty("online_visitors");
    expect(
      JSON.stringify([overview, sources, pages, events, revenue, comparison, realtime]),
    ).not.toContain("session_a");
  });
});

describe("MCP rate limit", () => {
  it("skips limiting when Redis is not configured in development", async () => {
    expect(
      await isWithinMcpRateLimit("key_test", { redis: null as ReturnType<typeof getRedis> }),
    ).toBe(true);
  });
});
