import { type SourcesTab, SourcesView } from "@/components/dashboard/sources/sources-view";
import { getDateRange } from "@/lib/date-range";
import { getDb } from "@/lib/db";
import { getLandingPages, getSourceReport } from "@/lib/queries/sources";
import { requireSite } from "@/lib/site-access";
import type { UtmField } from "@/lib/sources";

type SearchParams = {
  range?: string;
  tab?: string;
  utm?: string;
  ref?: string;
  limit?: string;
};

const VALID_UTM_FIELDS: UtmField[] = ["source", "medium", "campaign", "term", "content"];

export default async function SourcesPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ siteId }, query] = await Promise.all([params, searchParams]);
  const [site, db] = await Promise.all([requireSite(siteId), getDb()]);
  const range = getDateRange(query.range, site.timezone);
  const tab = resolveTab(query.tab);
  const utmField = resolveUtmField(query.utm);
  const referrer = tab === "referrers" ? normalizeReferrerFilter(query.ref) : null;
  const limit = query.limit === "50" ? 50 : 10;

  const [report, landingPageResult] = await Promise.all([
    getSourceReport(db, site.id, range, {
      kind: tab,
      utmField,
      limit,
    }),
    referrer
      ? getLandingPages(db, site.id, range, referrer, limit)
      : Promise.resolve({ items: [], hasMore: false }),
  ]);

  return (
    <SourcesView
      site={site}
      range={range}
      tab={tab}
      utmField={utmField}
      referrer={referrer}
      limit={limit}
      report={report}
      landingPages={landingPageResult.items}
      landingPagesHaveMore={landingPageResult.hasMore}
    />
  );
}

function resolveTab(value: string | undefined): SourcesTab {
  if (value === "referrers" || value === "utm" || value === "ai_assistants") return value;
  return "channels";
}

function resolveUtmField(value: string | undefined): UtmField {
  return VALID_UTM_FIELDS.includes(value as UtmField) ? (value as UtmField) : "source";
}

function normalizeReferrerFilter(value: string | undefined): string | null {
  const normalized = value?.trim();
  if (!normalized || normalized.length > 253) return null;
  if (
    [...normalized].some((character) => {
      const code = character.charCodeAt(0);
      return code <= 0x1f || code === 0x7f;
    })
  )
    return null;
  return normalized;
}
