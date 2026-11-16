import {
  ActionLink,
  type BarItem,
  BarList,
  Change,
  EmptyState,
  FadeSwap,
  Intro,
  LinkTabs,
  Panel,
  PillLink,
  SourceIcon,
} from "@/components/dashboard/ui";
import type { DateRange } from "@/lib/date-range";
import type { LandingPageItem, SourceReport, SourceReportItem } from "@/lib/queries/sources";
import { percentChange, type UtmField } from "@/lib/sources";
import { ChannelIcon, isChannelName } from "./channel-icon";
import { formatCount, formatDuration, formatMoney, formatPercent } from "./format";
import { LandingDialog } from "./landing-dialog";
import { type ShareSegment, ShareSummary } from "./share-summary";
import styles from "./sources.module.css";

export type SourcesTab = "channels" | "referrers" | "utm" | "ai_assistants";
type SourcesSite = { id: string; name: string; domain: string };

const TABS: { key: SourcesTab; label: string }[] = [
  { key: "channels", label: "Channels" },
  { key: "referrers", label: "Referrers" },
  { key: "utm", label: "UTM" },
  { key: "ai_assistants", label: "AI assistants" },
];

const UTM_FIELDS: { key: UtmField; label: string }[] = [
  { key: "source", label: "Source" },
  { key: "medium", label: "Medium" },
  { key: "campaign", label: "Campaign" },
  { key: "term", label: "Term" },
  { key: "content", label: "Content" },
];

const MAX_SEGMENTS = 6;

export function SourcesView({
  site,
  range,
  tab,
  utmField,
  referrer,
  limit,
  report,
  landingPages,
  landingPagesHaveMore,
  routeBasePath,
}: {
  site: SourcesSite;
  range: DateRange;
  tab: SourcesTab;
  utmField: UtmField;
  referrer: string | null;
  limit: 10 | 50;
  report: SourceReport;
  landingPages: LandingPageItem[];
  landingPagesHaveMore: boolean;
  routeBasePath?: string;
}) {
  const siteBase = routeBasePath ?? `/dashboard/${site.id}`;
  const basePath = `${siteBase}/sources`;
  const period = new URLSearchParams({ range: rangeKey(range), tab });
  if (tab === "utm") period.set("utm", utmField);

  const empty = report.totalVisitors === 0;
  const title = reportTitle(tab, utmField);
  const showReferrer = tab === "referrers" && referrer;

  return (
    <section className={styles.page} aria-label="Traffic sources">
      <Intro title="Where visitors come from">
        See which channels and referrers brought people to {site.name}.
      </Intro>

      {empty ? (
        <EmptyState
          icon={<TrailIcon />}
          title="No visits yet"
          action={
            <ActionLink href={`${siteBase}/settings?welcome=1`}>Install the tracker</ActionLink>
          }
        >
          Once your tracker is installed, this report will show which channels bring people to your
          site.
        </EmptyState>
      ) : (
        <>
          <ShareSummary
            title={title}
            totalVisitors={report.totalVisitors}
            totalSessions={report.totalSessions}
            change={percentChange(report.totalVisitors, report.previousVisitors)}
            segments={buildSegments(
              report.items,
              tab === "ai_assistants" ? "Other traffic" : "Other",
            )}
          />

          <Panel
            label={`${tabLabel(tab)} report`}
            order={1}
            toolbar={
              <>
                <LinkTabs
                  label="Source reports"
                  current={tab}
                  tabs={TABS.map((item) => ({
                    key: item.key,
                    label: item.label,
                    href: tabHref(basePath, range, item.key, utmField),
                  }))}
                />
                {tab === "utm" ? (
                  <LinkTabs
                    label="UTM dimension"
                    current={utmField}
                    tabs={UTM_FIELDS.map((field) => ({
                      key: field.key,
                      label: field.label,
                      href: `${basePath}?${new URLSearchParams({ range: rangeKey(range), tab, utm: field.key }).toString()}`,
                    }))}
                  />
                ) : null}
              </>
            }
            footer={
              report.hasMore && limit === 10 ? (
                <PillLink href={withParams(basePath, period, { limit: "50", referrer })}>
                  Show all
                </PillLink>
              ) : limit === 50 ? (
                <PillLink href={withParams(basePath, period, { limit: null, referrer })}>
                  Show top 10
                </PillLink>
              ) : null
            }
          >
            <FadeSwap k={`${tab}:${tab === "utm" ? utmField : ""}`}>
              <BarList
                variant="sources"
                columns={[
                  { label: "Visitors" },
                  { label: "Change" },
                  { label: "Bounce", hideOnMobile: true },
                  { label: "Time", hideOnMobile: true },
                  { label: "Revenue" },
                  { label: "Paying", hideOnMobile: true },
                ]}
                empty={
                  tab === "ai_assistants"
                    ? "No AI assistant visits in this range. When an AI assistant sends a visitor, it will appear here."
                    : "No visits in this range."
                }
                items={buildRows({ report, tab, basePath, period, limit, referrer })}
              />
            </FadeSwap>
          </Panel>
        </>
      )}

      {showReferrer ? (
        <LandingDialog
          referrer={referrer}
          items={landingPages}
          closeHref={withParams(basePath, period, { limit: limit === 50 ? "50" : null })}
          moreHref={
            landingPagesHaveMore && limit === 10
              ? withParams(basePath, period, { limit: "50", referrer })
              : limit === 50 && landingPages.length > 10
                ? withParams(basePath, period, { limit: null, referrer })
                : null
          }
          moreLabel={limit === 10 ? "Show all landing pages" : "Show top 10"}
        />
      ) : null}
    </section>
  );
}

function buildRows({
  report,
  tab,
  basePath,
  period,
  limit,
  referrer,
}: {
  report: SourceReport;
  tab: SourcesTab;
  basePath: string;
  period: URLSearchParams;
  limit: 10 | 50;
  referrer: string | null;
}): BarItem[] {
  const maxVisitors = Math.max(...report.items.map((item) => item.visitors), 1);
  return report.items.map((item) => ({
    key: item.key,
    label: item.name,
    icon: sourceIcon(item, tab),
    share: item.visitors / maxVisitors,
    selected: tab === "referrers" && referrer === item.key,
    ...(tab === "referrers"
      ? {
          href: withParams(basePath, period, {
            limit: limit === 50 ? "50" : null,
            referrer: item.key,
            includeReferrer: true,
          }),
          hrefLabel: `Show landing pages for ${item.name}`,
        }
      : {}),
    cells: [
      formatCount(item.visitors),
      <Change key="change" value={item.visitorChange} />,
      item.bounceRate === null ? "—" : formatPercent(item.bounceRate),
      formatDuration(item.avgSessionDurationMs),
      item.revenue === 0 && item.payingCustomers === 0 ? (
        <span key="revenue" className={styles.muted}>
          —
        </span>
      ) : (
        formatMoney(item.revenue, report.revenueCurrency)
      ),
      item.payingCustomers === 0 ? (
        <span key="paying" className={styles.muted}>
          —
        </span>
      ) : (
        formatCount(item.payingCustomers)
      ),
    ],
  }));
}

function sourceIcon(item: SourceReportItem, tab: SourcesTab) {
  if (tab === "channels" && isChannelName(item.name)) return <ChannelIcon name={item.name} />;
  return <SourceIcon source={item.name} host={item.host} compact />;
}

function buildSegments(items: SourceReportItem[], otherLabel: string): ShareSegment[] {
  const top = items.slice(0, MAX_SEGMENTS).map((item) => ({
    key: item.key,
    label: item.name,
    visitors: item.visitors,
    share: item.visitorShare,
  }));
  const remainder = 1 - top.reduce((total, segment) => total + segment.share, 0);
  if (remainder > 0.005) {
    top.push({
      key: "__other",
      label: otherLabel,
      visitors: 0,
      share: remainder,
    });
  }
  return top;
}

function TrailIcon() {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M5 24c6-.2 6.4-15 14-15 3 0 5 2.1 5 4.8 0 5.4-10.5 5.6-10.5 9.4 0 1.6 1.2 2.7 3 2.7 2.4 0 4-1.5 5.6-3.7"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="5" cy="24" r="1.8" fill="currentColor" />
      <circle cx="24" cy="13.8" r="1.8" fill="currentColor" />
    </svg>
  );
}

function reportTitle(tab: SourcesTab, field: UtmField) {
  if (tab === "channels") return "Visits by channel";
  if (tab === "referrers") return "Visits by referrer";
  if (tab === "ai_assistants") return "AI assistant referrals";
  const label = UTM_FIELDS.find((item) => item.key === field)?.label.toLowerCase() ?? "source";
  return `Visits by UTM ${label}`;
}

function tabLabel(tab: SourcesTab) {
  return TABS.find((item) => item.key === tab)?.label ?? "Sources";
}

function tabHref(basePath: string, range: DateRange, tab: SourcesTab, utmField: UtmField) {
  const params = new URLSearchParams({ range: rangeKey(range), tab });
  if (tab === "utm") params.set("utm", utmField);
  return `${basePath}?${params.toString()}`;
}

function withParams(
  basePath: string,
  current: URLSearchParams,
  options: { limit?: string | null; referrer?: string | null; includeReferrer?: boolean },
) {
  const params = new URLSearchParams(current);
  if (options.limit === null || options.limit === undefined) params.delete("limit");
  else params.set("limit", options.limit);
  if ((options.includeReferrer ?? Boolean(options.referrer)) && options.referrer)
    params.set("ref", options.referrer);
  else params.delete("ref");
  return `${basePath}?${params.toString()}`;
}

function rangeKey(range: DateRange): string {
  // The dashboard range selector owns the URL value; infer the matching key from the range's label here.
  const values: Record<string, string> = {
    Today: "today",
    Yesterday: "yesterday",
    "Last 7 days": "7d",
    "Last 30 days": "30d",
    "Last 90 days": "90d",
  };
  return values[range.label] ?? "7d";
}
