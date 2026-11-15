import type { EventType } from "@revtrail/db";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { shouldDropForBot } from "./bots";
import { enrichPayload } from "./enrich";
import type { Site, TrackerEnv } from "./env";
import { readProxyRequest } from "./proxy";
import { type QueueMessage, trailPayloadSchema } from "./schema";
import { getSite } from "./sites";

export type TrackerEventType = EventType;
type AppEnvironment = { Bindings: TrackerEnv };
type AppDependencies = { getSite?: (siteId: string, env: TrackerEnv) => Promise<Site | null> };

const MAX_BODY_BYTES = 8 * 1024;

export function createApp(dependencies: AppDependencies = {}) {
  const app = new Hono<AppEnvironment>();
  const lookupSite = dependencies.getSite ?? getSite;

  // Beacon requests use text/plain to avoid a browser CORS preflight.
  app.use(
    "/collect",
    cors({ origin: "*", allowMethods: ["POST"], allowHeaders: ["Content-Type"] }),
  );

  app.get("/health", (context) => context.text("ok"));
  app.options("/collect", (context) =>
    context.body(null, 204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type",
    }),
  );

  app.post("/collect", async (context) => {
    let rawBody: string;
    try {
      rawBody = await context.req.text();
    } catch {
      return context.text("Invalid payload", 400);
    }

    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return context.text("Payload too large", 413);
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return context.text("Invalid payload", 400);
    }

    const validation = trailPayloadSchema.safeParse(parsedJson);
    if (!validation.success) return context.text("Invalid payload", 400);

    const userAgent = context.req.header("User-Agent");
    if (shouldDropForBot(userAgent ?? null)) return context.body(null, 202);

    let site: Site | null;
    try {
      site = await lookupSite(validation.data.site, context.env);
    } catch {
      return context.text("Collector unavailable", 503);
    }
    if (!site) return context.text("Unknown site", 404);

    const hostname = validation.data.hostname.toLowerCase();
    const domain = site.domain.toLowerCase().replace(/\.$/, "");
    if (hostname !== domain && !hostname.endsWith(`.${domain}`)) {
      return context.text("Hostname is not allowed", 403);
    }

    if (site.overLimitAt && isCurrentUtcMonth(site.overLimitAt, new Date())) {
      return context.body(null, 202);
    }

    const proxy = readProxyRequest(context.req.raw.headers);
    const connectingIp = context.req.header("CF-Connecting-IP") ?? "";
    const clientIp = proxy?.clientIp ?? connectingIp;
    try {
      const limits = [
        context.env.RATE_LIMITER.limit({ key: `${site.id}:${clientIp}` }),
        ...(proxy
          ? [context.env.PROXY_RATE_LIMITER.limit({ key: `proxy:${proxy.connectingIp}` })]
          : []),
      ];
      const rates = await Promise.all(limits);
      if (rates.some((rate) => !rate.success)) return context.text("Rate limit exceeded", 429);
    } catch {
      return context.text("Collector unavailable", 503);
    }

    const cf = (context.req.raw as Request & { cf?: Parameters<typeof enrichPayload>[2] }).cf;
    const message = {
      eventId: crypto.randomUUID(),
      ts: new Date().toISOString(),
      ...enrichPayload(validation.data, userAgent ?? "", cf, proxy?.geo),
    };

    try {
      await context.env.EVENTS_QUEUE.send(message as QueueMessage);
    } catch {
      return context.text("Collector unavailable", 503);
    }

    return context.body(null, 202);
  });

  return app;
}

function isCurrentUtcMonth(date: Date, now: Date): boolean {
  return date.getUTCFullYear() === now.getUTCFullYear() && date.getUTCMonth() === now.getUTCMonth();
}

export const app = createApp();
