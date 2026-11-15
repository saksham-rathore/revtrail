import { NextResponse } from "next/server";
import { getCachedDemoRealtime } from "@/lib/demo-data";
import { limitDemoApiRequest } from "@/lib/demo-rate-limit";
import { getDemoSite } from "@/lib/site-access";

const cacheHeaders = {
  "Cache-Control": "public, max-age=0, s-maxage=15, stale-while-revalidate=15",
};

export async function GET(request: Request) {
  const limited = await limitDemoApiRequest(request);
  if (limited) return limited;

  // Deliberately do not read a site identifier from the URL or request body.
  const site = await getDemoSite();
  if (!site) {
    return NextResponse.json(
      { error: "The demo is being prepared." },
      { status: 404, headers: { "Cache-Control": "public, s-maxage=60" } },
    );
  }

  const snapshot = await getCachedDemoRealtime(site);
  return NextResponse.json(snapshot, { headers: cacheHeaders });
}
