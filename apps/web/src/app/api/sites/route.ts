import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { DomainValidationError } from "@/lib/domain";
import {
  createSite,
  createSiteInputSchema,
  DuplicateSiteDomainError,
  SiteLimitError,
} from "@/lib/queries/sites";
import { requireUser } from "@/lib/site-access";

export async function POST(request: Request) {
  const user = await requireUser();
  const body = await request.json().catch(() => null);
  const parsed = createSiteInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the site details and try again." },
      { status: 400 },
    );
  }

  try {
    const site = await createSite(await getDb(), user.id, parsed.data);
    return NextResponse.json({ site }, { status: 201 });
  } catch (error) {
    if (error instanceof DomainValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof DuplicateSiteDomainError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof SiteLimitError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    throw error;
  }
}
