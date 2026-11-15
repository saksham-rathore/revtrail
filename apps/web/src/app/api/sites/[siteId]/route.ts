import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { deleteSite, updateSite, updateSiteInputSchema } from "@/lib/queries/sites";
import { requireSite } from "@/lib/site-access";

type RouteContext = { params: Promise<{ siteId: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const { siteId } = await params;
  const site = await requireSite(siteId);
  const body = await request.json().catch(() => null);
  const parsed = updateSiteInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the site details and try again." },
      { status: 400 },
    );
  }

  const updated = await updateSite(await getDb(), site.id, site.ownerId, parsed.data);
  if (!updated) return NextResponse.json({ error: "Site not found." }, { status: 404 });
  return NextResponse.json({ site: updated });
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { siteId } = await params;
  const site = await requireSite(siteId);
  const body = (await request.json().catch(() => null)) as { domain?: unknown } | null;
  if (typeof body?.domain !== "string" || body.domain !== site.domain) {
    return NextResponse.json(
      { error: "Type the site's domain exactly to confirm deletion." },
      { status: 400 },
    );
  }

  const deleted = await deleteSite(await getDb(), site.id, site.ownerId);
  if (!deleted) return NextResponse.json({ error: "Site not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
