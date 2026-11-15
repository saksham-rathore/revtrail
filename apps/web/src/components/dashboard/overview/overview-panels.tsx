"use client";

import Link from "next/link";
import { useState } from "react";
import type { DateRangeKey } from "@/lib/date-range";
import { flagEmoji } from "@/lib/flag-emoji";
import type {
  OverviewEventItem,
  OverviewPanels as OverviewPanelData,
  OverviewSessionPanel,
} from "@/lib/queries/overview";
import styles from "./overview.module.css";

type PanelTab = { key: OverviewSessionPanel | "pages"; label: string };

const PANEL_TABS: Record<"pages" | "sources" | "locations" | "devices", PanelTab[]> = {
  pages: [
    { key: "pages", label: "Top pages" },
    { key: "entryPages", label: "Entry pages" },
    { key: "exitPages", label: "Exit pages" },
  ],
  sources: [
    { key: "channels", label: "Channels" },
    { key: "referrers", label: "Referrers" },
    { key: "campaigns", label: "UTM campaigns" },
  ],
  locations: [
    { key: "countries", label: "Countries" },
    { key: "regions", label: "Regions" },
    { key: "cities", label: "Cities" },
  ],
  devices: [
    { key: "devices", label: "Device type" },
    { key: "browsers", label: "Browser" },
    { key: "operatingSystems", label: "OS" },
  ],
};

export function OverviewPanels({
  panels,
  events,
  siteId,
  rangeKey,
  routeBasePath,
}: {
  panels: OverviewPanelData;
  events: OverviewEventItem[];
  siteId: string;
  rangeKey: DateRangeKey;
  routeBasePath?: string;
}) {
  const dashboardBasePath = routeBasePath ?? `/dashboard/${siteId}`;
  const [active, setActive] = useState<Record<keyof typeof PANEL_TABS, PanelTab["key"]>>({
    pages: "pages",
    sources: "channels",
    locations: "countries",
    devices: "devices",
  });
  const rangeQuery = new URLSearchParams({ range: rangeKey }).toString();
  const sourceParams = new URLSearchParams({
    range: rangeKey,
    tab: active.sources === "campaigns" ? "utm" : active.sources,
  });
  if (active.sources === "campaigns") sourceParams.set("utm", "campaign");

  return (
    <div className={styles.panelGrid}>
      <TabbedPanel
        title="Pages"
        tabs={PANEL_TABS.pages}
        selected={active.pages}
        onSelect={(key) => setActive((current) => ({ ...current, pages: key }))}
        items={panels[active.pages]}
        metric={active.pages === "pages" ? "pageviews" : "sessions"}
        empty="Page activity will appear here."
        countryFlags={false}
      />
      <TabbedPanel
        title="Sources"
        tabs={PANEL_TABS.sources}
        selected={active.sources}
        onSelect={(key) => setActive((current) => ({ ...current, sources: key }))}
        items={panels[active.sources]}
        metric="sessions"
        empty="Sources will appear when visitors arrive."
        viewAllHref={`${dashboardBasePath}/sources?${sourceParams.toString()}`}
        countryFlags={false}
      />
      <TabbedPanel
        title="Locations"
        tabs={PANEL_TABS.locations}
        selected={active.locations}
        onSelect={(key) => setActive((current) => ({ ...current, locations: key }))}
        items={panels[active.locations]}
        metric="sessions"
        empty="Location data will appear here."
        countryFlags={active.locations === "countries"}
      />
      <TabbedPanel
        title="Devices"
        tabs={PANEL_TABS.devices}
        selected={active.devices}
        onSelect={(key) => setActive((current) => ({ ...current, devices: key }))}
        items={panels[active.devices]}
        metric="sessions"
        empty="Device details will appear here."
      />
      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <div>
            <h3>Events</h3>
            <p>Most tracked custom events</p>
          </div>
          <Link href={`${dashboardBasePath}/events?${rangeQuery}`} className={styles.viewAll}>
            View all
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <RankedItems
          items={events}
          empty="Custom events will appear after you track an action."
          metric="events"
        />
      </section>
    </div>
  );
}

function TabbedPanel({
  title,
  tabs,
  selected,
  onSelect,
  items,
  metric,
  empty,
  viewAllHref,
  countryFlags = false,
}: {
  title: string;
  tabs: PanelTab[];
  selected: PanelTab["key"];
  onSelect: (key: PanelTab["key"]) => void;
  items: OverviewPanelData[OverviewSessionPanel] | OverviewPanelData["pages"];
  metric: string;
  empty: string;
  viewAllHref?: string;
  countryFlags?: boolean;
}) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <div>
          <h3>{title}</h3>
          <p>{metric === "pageviews" ? "Ranked by pageviews" : "Ranked by sessions"}</p>
        </div>
        {viewAllHref && (
          <Link href={viewAllHref} className={styles.viewAll}>
            View all <span aria-hidden="true">↗</span>
          </Link>
        )}
      </div>
      <div className={styles.tabs} role="tablist" aria-label={`${title} breakdown`}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selected === tab.key}
            className={styles.tab}
            onClick={() => onSelect(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <RankedItems items={items} empty={empty} metric={metric} countryFlags={countryFlags} />
    </section>
  );
}

function RankedItems({
  items,
  empty,
  metric,
  countryFlags = false,
}: {
  items: OverviewPanelData[OverviewSessionPanel] | OverviewPanelData["pages"] | OverviewEventItem[];
  empty: string;
  metric: string;
  countryFlags?: boolean;
}) {
  if (!items.length) return <p className={styles.panelEmpty}>{empty}</p>;

  return (
    <ol className={styles.rankedItems}>
      {items.map((item) => {
        const event = "conversionRate" in item ? item : null;
        const label = countryFlags ? countryName(item.label) : item.label;
        return (
          <li key={item.key}>
            <span className={styles.rankedMain}>
              <span className={styles.rankedName} title={label}>
                {countryFlags && (
                  <span className={styles.countryFlag} role="img" aria-label={`${label} flag`}>
                    {flagEmoji(item.key)}
                  </span>
                )}
                <span className={styles.truncate}>{label}</span>
              </span>
              <span className={styles.rankedStat}>
                {new Intl.NumberFormat("en-US").format(item.count)}
                <span>{metric}</span>
              </span>
            </span>
            <span className={styles.shareBar} aria-hidden="true">
              <span style={{ width: `${Math.min(100, Math.max(0, item.share * 100))}%` }} />
            </span>
            {event && (
              <span className={styles.conversion}>
                Conversion <strong>{formatPercent(event.conversionRate)}</strong>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function countryName(code: string): string {
  if (code === "ZZ") return "Unknown";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function formatPercent(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}
