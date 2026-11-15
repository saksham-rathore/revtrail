import { resolve } from "node:path";
import { createDb, desc, eq, events, sessions, visitors } from "@revtrail/db";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required to serve local development data.");

const db = createDb(databaseUrl);
const page = Bun.file(resolve(import.meta.dir, "index.html"));

Bun.serve({
  port: 5173,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/recent") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
      try {
        const [recentEvents, recentSessions, recentVisitors] = await Promise.all([
          db
            .select({
              ts: events.ts,
              type: events.type,
              name: events.name,
              path: events.path,
              duration_ms: events.durationMs,
              props: events.props,
            })
            .from(events)
            .where(eq(events.siteId, "site_dev"))
            .orderBy(desc(events.ts))
            .limit(20),
          db
            .select({
              started_at: sessions.startedAt,
              entry_path: sessions.entryPath,
              exit_path: sessions.exitPath,
              pageviews: sessions.pageviews,
              referrer_host: sessions.referrerHost,
              utm_source: sessions.utmSource,
              utm_medium: sessions.utmMedium,
              utm_campaign: sessions.utmCampaign,
              country: sessions.country,
              city: sessions.city,
              device: sessions.device,
              browser: sessions.browser,
              os: sessions.os,
            })
            .from(sessions)
            .where(eq(sessions.siteId, "site_dev"))
            .orderBy(desc(sessions.startedAt))
            .limit(5),
          db
            .select({
              visitor_id: visitors.visitorId,
              first_seen: visitors.firstSeen,
              last_seen: visitors.lastSeen,
              user_id: visitors.userId,
              first_utm_source: visitors.firstUtmSource,
            })
            .from(visitors)
            .where(eq(visitors.siteId, "site_dev"))
            .orderBy(desc(visitors.lastSeen))
            .limit(5),
        ]);

        return Response.json({
          events: recentEvents,
          sessions: recentSessions,
          visitors: recentVisitors,
        });
      } catch {
        return Response.json({ error: "Database unavailable" }, { status: 500 });
      }
    }

    if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
    return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  },
});

console.log("Local test page: http://localhost:5173");
