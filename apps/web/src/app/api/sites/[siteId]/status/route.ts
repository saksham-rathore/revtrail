import { sql } from "@revtrail/db";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireSite } from "@/lib/site-access";

type RouteContext = { params: Promise<{ siteId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { siteId } = await params;
  const site = await requireSite(siteId);
  const db = await getDb();

  // The tracker can cache “site not found” for 60 seconds, so a pre-creation event may take a minute to appear.
  const [status] = await db.execute<{
    hasEvents: boolean;
    lastEventAt: Date | null;
    lastPath: string | null;
    eventsLast24h: number;
  }>(sql`select
    exists (select 1 from events where site_id = ${site.id} and ts <= now()) as "hasEvents",
    (select ts from events where site_id = ${site.id} and ts <= now() order by ts desc limit 1) as "lastEventAt",
    (select path from events where site_id = ${site.id} and ts <= now() order by ts desc limit 1) as "lastPath",
    (select count(*)::int from events
      where site_id = ${site.id} and ts >= now() - interval '24 hours' and ts <= now()) as "eventsLast24h"
  `);

  return NextResponse.json(
    {
      hasEvents: status?.hasEvents ?? false,
      lastEventAt: status?.lastEventAt ?? null,
      lastPath: status?.lastPath ?? null,
      eventsLast24h: Number(status?.eventsLast24h ?? 0),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
