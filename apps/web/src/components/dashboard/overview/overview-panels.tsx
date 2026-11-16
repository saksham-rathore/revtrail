"use client";

import NumberFlow from "@number-flow/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Badge,
  BarList,
  Columns,
  DetailsButton,
  DetailsDialog,
  type OverviewBarListItem,
  Panel,
  PillTabs,
  SourceIcon,
} from "@/components/dashboard/ui";
import overviewStyles from "@/components/dashboard/ui/overview-panels.module.css";
import type { DateRangeKey } from "@/lib/date-range";
import { flagEmoji } from "@/lib/flag-emoji";
import type {
  OverviewEventItem,
  OverviewPanels as OverviewPanelData,
  OverviewPanelItem,
  OverviewPayment,
  OverviewSessionPanel,
} from "@/lib/queries/overview";
import layoutStyles from "./overview.module.css";

type PanelTab = { key: OverviewSessionPanel | "pages"; label: string };
type PanelName = "pages" | "sources" | "locations" | "devices";

const PANEL_TABS: Record<PanelName, PanelTab[]> = {
  pages: [
    { key: "pages", label: "Pages" },
    { key: "entryPages", label: "Entry" },
    { key: "exitPages", label: "Exit" },
  ],
  sources: [
    { key: "referrers", label: "All sources" },
    { key: "aiAssistants", label: "AI referrals" },
  ],
  locations: [
    { key: "countries", label: "Country" },
    { key: "cities", label: "City" },
    { key: "regions", label: "Region" },
  ],
  devices: [
    { key: "browsers", label: "Browser" },
    { key: "operatingSystems", label: "OS" },
    { key: "devices", label: "Device" },
  ],
};

export function OverviewPanels({
  panels,
  events,
  payments,
  siteId,
  rangeKey,
  routeBasePath,
}: {
  panels: OverviewPanelData;
  events: OverviewEventItem[];
  payments: OverviewPayment[];
  siteId: string;
  rangeKey: DateRangeKey;
  routeBasePath?: string;
}) {
  const dashboardBasePath = routeBasePath ?? `/dashboard/${siteId}`;
  const [active, setActive] = useState<Record<PanelName, PanelTab["key"]>>({
    pages: "pages",
    sources: "referrers",
    locations: "countries",
    devices: "browsers",
  });
  const reducedMotion = useReducedMotion();
  const sourceTab =
    active.sources === "campaigns"
      ? "utm"
      : active.sources === "aiAssistants"
        ? "ai_assistants"
        : active.sources;
  const sourceParams = new URLSearchParams({ range: rangeKey, tab: sourceTab });
  if (active.sources === "campaigns") sourceParams.set("utm", "campaign");

  function select(panel: PanelName, key: PanelTab["key"]) {
    setActive((current) => ({ ...current, [panel]: key }));
  }

  return (
    <div className={layoutStyles.panelGrid}>
      <TabbedPanel
        order={0}
        title="Pages"
        tabs={PANEL_TABS.pages}
        selected={active.pages}
        onSelect={(key) => select("pages", key)}
        items={panels[active.pages]}
        mode="pages"
        empty="Page activity will appear here."
        reducedMotion={reducedMotion}
      />
      <TabbedPanel
        order={1}
        title="Sources"
        tabs={PANEL_TABS.sources}
        selected={active.sources}
        onSelect={(key) => select("sources", key)}
        items={panels[active.sources]}
        mode="sources"
        empty="Sources will appear when visitors arrive."
        viewAllHref={`${dashboardBasePath}/sources?${sourceParams.toString()}`}
        reducedMotion={reducedMotion}
      />
      <TabbedPanel
        order={2}
        title="Devices"
        tabs={PANEL_TABS.devices}
        selected={active.devices}
        onSelect={(key) => select("devices", key)}
        items={panels[active.devices]}
        mode="devices"
        empty="Device details will appear here."
        reducedMotion={reducedMotion}
      />
      <TabbedPanel
        order={3}
        title="Locations"
        tabs={PANEL_TABS.locations}
        selected={active.locations}
        onSelect={(key) => select("locations", key)}
        items={panels[active.locations]}
        mode="locations"
        empty="Location details will appear here."
        reducedMotion={reducedMotion}
      />
      <EventsPanel
        events={events}
        href={`${dashboardBasePath}/events?${new URLSearchParams({ range: rangeKey })}`}
        reducedMotion={reducedMotion}
      />
      <PaymentsPanel payments={payments} reducedMotion={reducedMotion} />
    </div>
  );
}

function TabbedPanel({
  order,
  title,
  tabs,
  selected,
  onSelect,
  items,
  mode,
  empty,
  viewAllHref,
  reducedMotion,
}: {
  order: number;
  title: string;
  tabs: PanelTab[];
  selected: PanelTab["key"];
  onSelect: (key: PanelTab["key"]) => void;
  items: OverviewPanelData[OverviewSessionPanel] | OverviewPanelData["pages"];
  mode: "pages" | "sources" | "locations" | "devices";
  empty: string;
  viewAllHref?: string;
  reducedMotion: boolean | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const rows = items ?? [];
  const currentTab = tabs.find((tab) => tab.key === selected)?.label ?? title;
  return (
    <Panel
      variant="overview"
      order={order}
      label={title}
      toolbar={
        <>
          <PillTabs
            label={`${title} breakdown`}
            variant="overview"
            tabs={tabs.map((tab) => ({ value: tab.key, label: tab.label }))}
            value={selected}
            onChange={onSelect}
          />
          <ColumnLabels mode={mode} selected={selected} />
        </>
      }
      footer={
        <>
          {expanded ? (
            <DetailsDialog
              title={`${title} · ${currentTab}`}
              onClose={() => setExpanded(false)}
              variant="overview"
            >
              <RankedItems
                items={rows}
                mode={mode}
                selected={selected}
                empty={empty}
                expanded
                reducedMotion={reducedMotion}
              />
              {viewAllHref ? (
                <Link className={overviewStyles.dialogLink} href={viewAllHref}>
                  View all sources →
                </Link>
              ) : null}
            </DetailsDialog>
          ) : null}
        </>
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={String(selected)}
          initial={reducedMotion ? false : { opacity: 0.72, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          {...(reducedMotion ? {} : { exit: { opacity: 0, y: -2 } })}
          transition={{ duration: reducedMotion ? 0 : 0.18, ease: "easeOut" }}
        >
          <RankedItems
            items={rows}
            mode={mode}
            selected={selected}
            empty={empty}
            expanded={false}
            reducedMotion={reducedMotion}
            onDetails={() => setExpanded(true)}
          />
        </motion.div>
      </AnimatePresence>
    </Panel>
  );
}

function EventsPanel({
  events,
  href,
  reducedMotion,
}: {
  events: OverviewEventItem[];
  href: string;
  reducedMotion: boolean | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const rows = (full: boolean) => (
    <RankedItems
      items={events}
      mode="events"
      selected="pages"
      empty="Custom events will appear after you track an action."
      expanded={full}
      reducedMotion={reducedMotion}
      onDetails={full ? undefined : () => setExpanded(true)}
    />
  );
  return (
    <Panel
      variant="overview"
      order={4}
      label="Events"
      toolbar={
        <>
          <PillTabs
            label="Events breakdown"
            variant="overview"
            tabs={[{ value: "custom", label: "Custom events" }]}
            value="custom"
            onChange={() => {}}
          />
          <Columns variant="overview" labels={["Visitors ⌄", "Conversion"]} />
        </>
      }
      footer={
        <>
          {expanded ? (
            <DetailsDialog
              title="Events · Custom events"
              onClose={() => setExpanded(false)}
              variant="overview"
            >
              {rows(true)}
              <Link className={overviewStyles.dialogLink} href={href}>
                View all events →
              </Link>
            </DetailsDialog>
          ) : null}
        </>
      }
    >
      {rows(false)}
    </Panel>
  );
}

function PaymentsPanel({
  payments,
  reducedMotion,
}: {
  payments: OverviewPayment[];
  reducedMotion: boolean | null;
}) {
  const [tab, setTab] = useState<"payments" | "refunds">("payments");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const [expanded, setExpanded] = useState(false);
  const hasRefunds = payments.some((payment) => payment.amount < 0);
  const items = payments.filter((payment) =>
    tab === "payments" ? payment.amount > 0 : payment.amount < 0,
  );
  const rows = (full: boolean) =>
    items.length ? (
      <ol className={overviewStyles.rankedItems}>
        {(full ? items : items.slice(0, 7)).map((payment, index) => {
          const refund = payment.amount < 0;
          return (
            <motion.li
              key={payment.id}
              className={overviewStyles.paymentRow}
              data-refund={refund || undefined}
              initial={reducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.3,
                delay: reducedMotion ? 0 : index * 0.035,
              }}
            >
              <span className={overviewStyles.paymentAmount} data-refund={refund || undefined}>
                <span>
                  {refund ? "−" : "+"}
                  {formatMoney(Math.abs(payment.amount), payment.currency)}
                </span>
                <Badge size="compact" tone={refund ? "danger" : "success"}>
                  {refund ? "Refund" : "Payment"}
                </Badge>
              </span>
              <span className={overviewStyles.rankedName}>
                <SourceIcon source={payment.source} host={payment.host} compact />
                <span className={overviewStyles.truncate}>{payment.source}</span>
              </span>
              <span className={overviewStyles.paymentCountry}>
                {payment.country ? flagEmoji(payment.country) : "—"}
              </span>
              <time dateTime={payment.occurredAt}>
                {now === null ? "—" : relativePaymentTime(payment.occurredAt, now)}
              </time>
            </motion.li>
          );
        })}
      </ol>
    ) : (
      <p className={overviewStyles.panelEmpty}>
        {tab === "payments"
          ? "No payments yet — connect Dodo in Settings"
          : "No refunds in this range."}
      </p>
    );
  return (
    <Panel
      variant="overview"
      order={5}
      label="Recent payments"
      toolbar={
        <PillTabs
          label="Recent payments breakdown"
          variant="overview"
          tabs={[
            { value: "payments", label: "Payments" },
            ...(hasRefunds ? [{ value: "refunds" as const, label: "Refunds" }] : []),
          ]}
          value={tab}
          onChange={setTab}
        />
      }
      footer={
        <>
          <DetailsButton label="DETAILS" onClick={() => setExpanded(true)} variant="overview" />
          {expanded ? (
            <DetailsDialog
              title={tab === "payments" ? "Recent payments" : "Recent refunds"}
              onClose={() => setExpanded(false)}
              variant="overview"
            >
              {rows(true)}
            </DetailsDialog>
          ) : null}
        </>
      }
    >
      {rows(false)}
    </Panel>
  );
}

function ColumnLabels({
  mode,
  selected,
}: {
  mode: "pages" | "sources" | "locations" | "devices";
  selected: PanelTab["key"];
}) {
  if (mode === "pages") {
    return (
      <Columns
        variant="overview"
        labels={["Visitors ⌄", selected === "pages" ? "Page views" : "Sessions"]}
      />
    );
  }
  if (mode === "sources") return <Columns variant="overview" labels={["Visitors ⌄", "Sessions"]} />;
  return <Columns variant="overview" labels={["Visitors"]} />;
}

function RankedItems({
  items,
  mode,
  selected,
  empty,
  expanded,
  reducedMotion,
  onDetails,
}: {
  items: Array<OverviewPanelItem | OverviewEventItem>;
  mode: "pages" | "sources" | "locations" | "devices" | "events";
  selected: PanelTab["key"];
  empty: string;
  expanded: boolean;
  reducedMotion: boolean | null;
  onDetails?: (() => void) | undefined;
}) {
  const data: OverviewBarListItem[] = items.map((item) => {
    const event = "conversionRate" in item ? item : null;
    const isSource = mode === "sources";
    const isPage = mode === "pages";
    const isCountry = mode === "locations" && selected === "countries";
    const label = isCountry ? countryName(item.label) : item.label;
    const sourceHost =
      isSource && (selected === "referrers" || selected === "aiAssistants") ? item.key : null;
    const kind = mode === "events" ? "events" : isSource ? "sources" : "pages";
    const countLabel = mode === "events" ? "event" : isPage ? "page" : "session";
    const mainValue = mode === "events" ? item.count : item.visitors;
    const secondaryValue =
      mode === "events" ? (event?.conversionRate ?? 0) : isPage || isSource ? item.count : null;
    const cells =
      mode === "events"
        ? [
            <NumberFlow key="visitors" value={item.visitors} animated={!reducedMotion} />,
            <NumberFlow
              key="conversion"
              value={event?.conversionRate ?? 0}
              format={{ maximumFractionDigits: 1 }}
              suffix="%"
              animated={!reducedMotion}
            />,
          ]
        : [
            formatCount(mainValue),
            ...(secondaryValue === null ? [] : [formatCount(secondaryValue)]),
          ];
    return {
      key: item.key,
      label,
      value: item.share,
      kind,
      mode,
      cells,
      icon: isCountry ? (
        <span className={overviewStyles.countryFlag} role="img" aria-label={`${label} flag`}>
          {flagEmoji(item.key)}
        </span>
      ) : isSource ? (
        <SourceIcon source={label} host={sourceHost} compact />
      ) : undefined,
      shareLabel: `${Math.round(item.share * 100)}%`,
      shareTitle: `${Math.round(item.share * 100)}% of ${countLabel}s`,
    };
  });
  return (
    <BarList
      layout="overview"
      items={data}
      empty={empty}
      max={expanded ? data.length : 7}
      {...(expanded || !onDetails ? {} : { details: { label: "DETAILS", onClick: onDetails } })}
    />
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

function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatMoney(amount: number, currency: string | null): string {
  if (!currency) return "—";
  try {
    const fractionDigits =
      new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: fractionDigits,
    }).format(amount / 10 ** fractionDigits);
  } catch {
    return "—";
  }
}

function relativePaymentTime(occurredAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(occurredAt)) / 1000));
  if (seconds < 60) return seconds < 5 ? "just now" : `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
