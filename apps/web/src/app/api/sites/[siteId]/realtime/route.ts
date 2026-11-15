import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getRealtimeSnapshot } from "@/lib/queries/realtime";
import { requireSite } from "@/lib/site-access";

type RouteContext = { params: Promise<{ siteId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { siteId } = await params;
  const site = await requireSite(siteId);
  const snapshot = await getRealtimeSnapshot(await getDb(), site.id, site.createdAt, site.timezone);

  return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
}
