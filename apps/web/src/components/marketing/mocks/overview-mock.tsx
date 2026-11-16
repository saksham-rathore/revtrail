"use client";

import { useState } from "react";
import { OverviewChart } from "@/components/dashboard/overview/overview-chart";
import { Badge, Card, PillTabs, SourceIcon } from "@/components/dashboard/ui";
import {
  formatSampleNumber,
  marketingSampleData,
  marketingSampleTotals,
} from "@/components/marketing/sample-data";
import type { OverviewData, OverviewPanelItem } from "@/lib/queries/overview";

const onlineVisitors = marketingSampleData.overview.onlineVisitors;
const currency = "USD";
const seriesLabels = [
  "Nov 3",
  "Nov 4",
  "Nov 5",
  "Nov 6",
  "Nov 7",
  "Nov 8",
  "Nov 9",
  "Nov 10",
  "Nov 11",
  "Nov 12",
  "Nov 13",
  "Nov 14",
  "Nov 15",
  "Nov 16",
];

const overviewData = createOverviewData();

export function OverviewMock() {
  return (
    <section className="mk-mock-overview" aria-label="Sample Revtrail dashboard overview">
      <aside className="mk-mock-sidebar" aria-label="Sample dashboard navigation">
        <div className="mk-mock-workspace">
          <span className="mk-mock-workspace-mark" aria-hidden="true">
            A
          </span>
          <span>
            <strong>Acme Analytics (demo)</strong>
            <small>demo.revtrail.app</small>
          </span>
        </div>
        <div className="mk-mock-side-search">
          <SearchIcon /> Search pages <kbd>⌘K</kbd>
        </div>
        <nav className="mk-mock-side-nav" aria-label="Dashboard pages">
          <span>
            <GridIcon /> All websites
          </span>
          <span className="is-active">
            <GridIcon /> Overview
          </span>
          <span>
            <PulseIcon /> Realtime
          </span>
          <span>
            <GlobeIcon /> Sources
          </span>
          <span>
            <ListIcon /> Events
          </span>
          <span>
            <MoneyIcon /> Revenue
          </span>
        </nav>
        <div className="mk-mock-side-footer">
          <Badge tone="neutral">Demo · Sample data</Badge>
          <p>Explore fictional websites. Realtime activity is simulated.</p>
          <span className="mk-mock-side-button">Start for free</span>
          <div className="mk-mock-theme-stub" aria-hidden="true">
            <span>▣</span>
            <span>☼</span>
            <span>◐</span>
          </div>
        </div>
      </aside>

      <div className="mk-mock-dashboard-main">
        <header className="mk-mock-topbar">
          <div className="mk-mock-page-title">
            <button type="button" aria-label="Open dashboard navigation">
              <MenuIcon />
            </button>
            <h2>Overview</h2>
            <span
              className="mk-mock-live-pill"
              role="status"
              aria-label={`${onlineVisitors} visitors online`}
            >
              <svg viewBox="0 0 120 42" preserveAspectRatio="none" aria-hidden="true">
                <path d="M8 22C15 5 47 2 72 3c24 1 43 6 43 16 0 11-20 16-48 17C40 38 8 37 4 27 1 19 20 9 36 7" />
              </svg>
              <i /> {onlineVisitors} online
            </span>
            <Badge tone="neutral">Demo</Badge>
          </div>
          <button className="mk-mock-range" type="button">
            {marketingSampleData.periods.overview}
            <ChevronIcon />
          </button>
        </header>

        <div className="mk-mock-content">
          <OverviewChart
            kpis={overviewData.kpis}
            series={overviewData.series}
            bucket="day"
            includesToday
            currency={currency}
          />
          <div className="mk-mock-panels">
            <BreakdownPanel title="Pages" kind="pages" items={overviewData.panels.pages} />
            <BreakdownPanel title="Sources" kind="sources" items={overviewData.panels.referrers} />
          </div>
        </div>
      </div>
    </section>
  );
}

function BreakdownPanel({
  title,
  kind,
  items,
}: {
  title: string;
  kind: "pages" | "sources";
  items: OverviewPanelItem[];
}) {
  const options =
    kind === "pages"
      ? [
          { value: "pages", label: "Pages" },
          { value: "entry", label: "Entry" },
          { value: "exit", label: "Exit" },
        ]
      : [
          { value: "all", label: "All sources" },
          { value: "ai", label: "AI referrals" },
        ];
  const [selected, setSelected] = useState(options[0]?.value ?? "");
  const total = Math.max(1, items[0]?.count ?? 1);

  return (
    <Card className="mk-mock-panel" aria-label={title}>
      <div className="mk-mock-panel-toolbar">
        <PillTabs
          label={`${title} breakdown`}
          tabs={options}
          value={selected}
          onChange={setSelected}
        />
        <span className="mk-mock-column-labels">
          <span>{kind === "pages" ? "Visitors" : "Visitors"}</span>
          <span>{kind === "pages" ? "Page views" : "Sessions"}</span>
        </span>
      </div>
      <Card variant="inner" className="mk-mock-rows">
        {items.slice(0, 5).map((item) => {
          const share = Math.max(10, (item.count / total) * 100);
          return (
            <div className={`mk-mock-row is-${kind}`} key={item.key}>
              <span
                className="mk-mock-row-fill"
                style={{ width: `${share}%` }}
                aria-hidden="true"
              />
              <span className="mk-mock-row-label">
                {kind === "sources" ? (
                  <SourceIcon
                    source={item.label}
                    {...(item.label === "X" ? { host: "x.com" } : {})}
                    compact
                  />
                ) : null}
                <span>{item.label}</span>
              </span>
              <strong>
                {formatSampleNumber(
                  kind === "pages" ? Math.round(item.count / 1.5) : item.visitors,
                )}
              </strong>
              <strong>{formatSampleNumber(item.count)}</strong>
            </div>
          );
        })}
      </Card>
    </Card>
  );
}

function createOverviewData(): OverviewData {
  const currentRevenue = marketingSampleTotals.fourteenDayRevenue * 100;
  const revenuePerVisitor = currentRevenue / marketingSampleData.overview.visitors;
  const previousRevenue = marketingSampleData.overview.previousRevenue * 100;
  const previousRevenuePerVisitor = previousRevenue / marketingSampleData.overview.previousVisitors;
  const pageItems = marketingSampleData.pages.map((page) => ({
    key: page.path,
    label: page.path,
    count: page.pageviews,
    share: page.pageviews / marketingSampleData.overview.pageviews,
    visitors: Math.round(page.pageviews / 1.5),
    revenue: 0,
    paymentCount: 0,
  }));
  const sourceItems = marketingSampleData.revenueBySource.map((source) => ({
    key: source.name,
    label: source.name,
    count: source.visitors,
    share: source.visitors / marketingSampleData.overview.visitors,
    visitors: source.visitors,
    revenue: source.fourteenDayRevenue * 100,
    paymentCount: source.fourteenDayCustomers,
  }));
  const panels = {
    pages: pageItems,
    entryPages: pageItems,
    exitPages: pageItems,
    channels: sourceItems,
    referrers: sourceItems,
    campaigns: [],
    aiAssistants: sourceItems.filter((item) => item.label === "ChatGPT"),
    countries: [],
    regions: [],
    cities: [],
    devices: [],
    browsers: [],
    operatingSystems: [],
  };

  return {
    hasData: true,
    kpis: {
      visitors: {
        current: marketingSampleData.overview.visitors,
        previous: marketingSampleData.overview.previousVisitors,
      },
      pageviews: {
        current: marketingSampleData.overview.pageviews,
        previous: marketingSampleData.overview.previousPageviews,
      },
      sessions: {
        current: marketingSampleData.overview.sessions,
        previous: marketingSampleData.overview.previousSessions,
      },
      bounceRate: {
        current: marketingSampleData.overview.bounceRate / 100,
        previous: marketingSampleData.overview.previousBounceRate / 100,
      },
      avgDuration: {
        current: marketingSampleData.overview.averageDurationMs,
        previous: marketingSampleData.overview.previousAverageDurationMs,
      },
      revenue: { current: currentRevenue, previous: previousRevenue },
      revenuePerVisitor: { current: revenuePerVisitor, previous: previousRevenuePerVisitor },
      revenueCurrency: currency,
    },
    series: marketingSampleData.overview.visitorSeries.map((visitors, index) => {
      const revenue = Math.round(currentRevenue / 14 + ((index % 4) - 1.5) * 115);
      const previousPointRevenue = Math.round(previousRevenue / 14 + ((index % 3) - 1) * 90);
      return {
        timestamp: new Date(Date.UTC(2026, 10, 3 + index)).toISOString(),
        label: seriesLabels[index] ?? `Nov ${index + 3}`,
        visitors,
        previousVisitors: marketingSampleData.overview.previousVisitorSeries[index] ?? visitors,
        pageviews: Math.round(visitors * 2.61),
        previousPageviews: Math.round(
          (marketingSampleData.overview.previousVisitorSeries[index] ?? visitors) * 2.89,
        ),
        sessions: Math.round(visitors * 1.48),
        previousSessions: Math.round(
          (marketingSampleData.overview.previousVisitorSeries[index] ?? visitors) * 1.44,
        ),
        bounceRate: marketingSampleData.overview.bounceRate / 100,
        previousBounceRate: marketingSampleData.overview.previousBounceRate / 100,
        avgDuration: marketingSampleData.overview.averageDurationMs,
        previousAvgDuration: marketingSampleData.overview.previousAverageDurationMs,
        revenue,
        previousRevenue: previousPointRevenue,
        payments: index % 3 === 1 ? 1 + (index % 2) : 0,
        previousPayments: index % 4 === 1 ? 1 : 0,
        topSource:
          marketingSampleData.revenueBySource[index % marketingSampleData.revenueBySource.length]
            ?.name ?? null,
      };
    }),
    panels,
    events: [],
    recentPayments: [],
  };
}

function GridIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="3" y="3" width="5" height="5" rx="1" />
      <rect x="12" y="3" width="5" height="5" rx="1" />
      <rect x="3" y="12" width="5" height="5" rx="1" />
      <rect x="12" y="12" width="5" height="5" rx="1" />
    </svg>
  );
}
function PulseIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="M3 10h3l2-4 3.5 8 2-4H17" />
    </svg>
  );
}
function GlobeIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="M3 10h14M10 3c2 2 2 12 0 14M10 3c-2 2-2 12 0 14" />
    </svg>
  );
}
function ListIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M7 5h10M7 10h10M7 15h10M3.5 5h.1M3.5 10h.1M3.5 15h.1" />
    </svg>
  );
}
function MoneyIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="M12.5 7.5c-.5-.6-1.2-.9-2.2-.9-1.2 0-2 .6-2 1.5 0 2.2 4.2.9 4.2 3 0 1-.9 1.8-2.3 1.8-1 0-1.9-.4-2.5-1.1M10 5.3v9.4" />
    </svg>
  );
}
function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="4.5" />
      <path d="m12 12 4.5 4.5" />
    </svg>
  );
}
function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 5h14M3 10h14M3 15h14" />
    </svg>
  );
}
function ChevronIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}
