import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app";
import type { TrackerEnv } from "./env";

const payload = {
  site: "site_demo",
  type: "pageview",
  hostname: "myapp.com",
  path: "/start",
  title: "Start",
  visitorId: "visitor-1",
  sessionId: "session-1",
  screenWidth: 1440,
  lang: "en-US",
};

function createBindings() {
  const send = vi.fn(async (_message: unknown) => undefined);
  const limit = vi.fn(async () => ({ success: true }));
  const env = {
    HYPERDRIVE: {} as Hyperdrive,
    EVENTS_QUEUE: { send },
    RATE_LIMITER: { limit },
  } as unknown as TrackerEnv;
  return { env, send, limit };
}

async function collect(
  app: ReturnType<typeof createApp>,
  env: TrackerEnv,
  body: unknown = payload,
  headers: Record<string, string> = { "Content-Type": "text/plain", "User-Agent": "Mozilla/5.0 Chrome/123.0" },
) {
  return app.request(
    "/collect",
    { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) },
    env,
  );
}

describe("tracker collector", () => {
  it("returns ok from health", async () => {
    const app = createApp();
    const response = await app.request("/health");

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("ok");
  });

  it("returns 202 and queues nothing for bot user agents", async () => {
    const getSite = vi.fn(async () => ({ id: "site_demo", domain: "myapp.com" }));
    const app = createApp({ getSite });
    const { env, send } = createBindings();

    const response = await collect(app, env, payload, {
      "Content-Type": "text/plain",
      "User-Agent": "Googlebot/2.1 (+http://www.google.com/bot.html)",
    });

    expect(response.status).toBe(202);
    expect(getSite).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown site", async () => {
    const app = createApp({ getSite: vi.fn(async () => null) });
    const { env } = createBindings();

    expect((await collect(app, env)).status).toBe(404);
  });

  it.each(["other.com", "evilmyapp.com"])("rejects hostname %s", async (hostname) => {
    const app = createApp({ getSite: vi.fn(async () => ({ id: "site_demo", domain: "myapp.com" })) });
    const { env, send } = createBindings();

    const response = await collect(app, env, { ...payload, hostname });

    expect(response.status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it("allows a proper site subdomain", async () => {
    const app = createApp({ getSite: vi.fn(async () => ({ id: "site_demo", domain: "myapp.com" })) });
    const { env, send } = createBindings();

    const response = await collect(app, env, { ...payload, hostname: "www.myapp.com" });

    expect(response.status).toBe(202);
    expect(send).toHaveBeenCalledOnce();
  });

  it("returns 413 when the request body exceeds 8 KB", async () => {
    const app = createApp({ getSite: vi.fn(async () => ({ id: "site_demo", domain: "myapp.com" })) });
    const { env } = createBindings();

    const response = await collect(app, env, "x".repeat(8 * 1024 + 1));

    expect(response.status).toBe(413);
  });

  it("does not place the client IP or raw user agent in the queue message", async () => {
    const app = createApp({ getSite: vi.fn(async () => ({ id: "site_demo", domain: "myapp.com" })) });
    const { env, send } = createBindings();
    const rawUserAgent = "Mozilla/5.0 SecretBrowser/9.9";

    const response = await collect(app, env, payload, {
      "Content-Type": "text/plain",
      "User-Agent": rawUserAgent,
      "CF-Connecting-IP": "203.0.113.42",
    });

    expect(response.status).toBe(202);
    const message = send.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(message).toBeDefined();
    expect(message).not.toHaveProperty("ip");
    expect(message).not.toHaveProperty("ipAddress");
    expect(message).not.toHaveProperty("userAgent");
    expect(JSON.stringify(message)).not.toContain("203.0.113.42");
    expect(JSON.stringify(message)).not.toContain(rawUserAgent);
  });

  it("answers preflight requests with the required CORS headers", async () => {
    const app = createApp();
    const response = await app.request("/collect", {
      method: "OPTIONS",
      headers: { Origin: "https://myapp.com", "Access-Control-Request-Method": "POST" },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-methods")).toContain("POST");
    expect(response.headers.get("access-control-allow-headers")).toContain("Content-Type");
  });
});
