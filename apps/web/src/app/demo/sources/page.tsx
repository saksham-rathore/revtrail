import { DemoUnavailable } from "@/components/dashboard/demo-unavailable";
import { type SourcesTab, SourcesView } from "@/components/dashboard/sources/sources-view";
import { getDateRange, parseDateRange } from "@/lib/date-range";
import { getCachedDemoSources } from "@/lib/demo-data";
import { getDemoSite } from "@/lib/site-access";
import type { UtmField } from "@/lib/sources";

type SearchParams = {
  range?: string;
  tab?: string;
  utm?: string;
  ref?: string;
  limit?: string;
};

const VALID_UTM_FIELDS: UtmField[] = ["source", "medium", "campaign", "term", "content"];

export default async function DemoSourcesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [site, query] = await Promise.all([getDemoSite(), searchParams]);
  if (!site) return <DemoUnavailable />;

  const rangeKey = parseDateRange(query.range);
  const tab = resolveTab(query.tab);
  const utmField = resolveUtmField(query.utm);
  const referrer = tab === "referrers" ? normalizeReferrerFilter(query.ref) : null;
  const limit = query.limit === "50" ? 50 : 10;
  const { report, landingPages } = await getCachedDemoSources(site, {
    rangeKey,
    tab,
    utmField,
    referrer,
    limit,
  });

  return (
    <SourcesView
      site={site}
      range={getDateRange(rangeKey, site.timezone)}
      tab={tab}
      utmField={utmField}
      referrer={referrer}
      limit={limit}
      report={report}
      landingPages={landingPages.items}
      landingPagesHaveMore={landingPages.hasMore}
      routeBasePath="/demo"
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
