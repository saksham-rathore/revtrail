import type { createDb } from "@revtrail/db";
import { desc, eq, sql } from "@revtrail/db";
import { apiKeys, events, sessions, sites } from "@revtrail/db/schema";
import { and, count, gte, inArray, lt } from "drizzle-orm";
import type { VerifiedApiKey } from "@/lib/api-keys";
import { assertKeyCanAccessSite } from "@/lib/api-keys";
import type { DateRange } from "@/lib/date-range";
import { getDateRange } from "@/lib/date-range";
import { DomainValidationError } from "@/lib/domain";
import { planForUser } from "@/lib/plans";
import { getEventsOverview } from "@/lib/queries/events";
import { getOverviewData, getOverviewKpis } from "@/lib/queries/overview";
import { getRealtimeSnapshot } from "@/lib/queries/realtime";
import { getRevenueDashboardData } from "@/lib/queries/revenue";
import { createSite, createSiteInputSchema, findOwnedSite, listSites } from "@/lib/queries/sites";
import { getSourceReport } from "@/lib/queries/sources";

type Database = ReturnType<typeof createDb>;
export type McpRange = "today" | "yesterday" | "7d" | "30d" | "90d";
export type McpFramework =
  | "html"
  | "nextjs-app"
  | "nextjs-pages"
  | "react-vite"
  | "astro"
  | "vue"
  | "nuxt"
  | "sveltekit"
  | "wordpress"
  | "other";

export type McpToolContext = {
  db: Database;
  key: VerifiedApiKey;
  appUrl: string;
  trackerUrl: string;
  now?: () => Date;
  sleep?: (milliseconds: number) => Promise<void>;
  createSite?: typeof createSite;
};

export type MetricValue = {
  current: number | null;
  previous: number | null;
  change: number | null;
};
export type MetricComparison = Record<string, MetricValue>;

const defaultSleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

export async function accessibleSite(db: Database, key: VerifiedApiKey, siteId: string) {
  if (!(await assertKeyCanAccessSite(db, key, siteId))) {
    throw new Error(
      "Site not found or this key cannot access it — call list_sites to see accessible sites.",
    );
  }
  const site = await findOwnedSite(db, siteId, key.userId);
  if (!site) {
    throw new Error(
      "Site not found or this key cannot access it — call list_sites to see accessible sites.",
    );
  }
  return site;
}

export async function executeMcpTool(
  context: McpToolContext,
  toolName: string,
  input: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  switch (toolName) {
    case "list_sites":
      return listSitesTool(context);
    case "create_site":
      return createSiteTool(context, input);
    case "get_install_instructions":
      return getInstallInstructionsTool(context, input);
    case "verify_install":
      return verifyInstallTool(context, input);
    case "verify_event":
      return verifyEventTool(context, input);
    case "connect_payments":
      return connectPaymentsTool(context, input);
    case "get_overview":
      return getOverviewTool(context, input);
    case "get_sources":
      return getSourcesTool(context, input);
    case "get_pages":
      return getPagesTool(context, input);
    case "get_events":
      return getEventsTool(context, input);
    case "get_revenue":
      return getRevenueTool(context, input);
    case "compare_periods":
      return comparePeriodsTool(context, input);
    case "get_realtime":
      return getRealtimeTool(context, input);
    default:
      throw new Error(`Unknown Revtrail tool: ${toolName}`);
  }
}

async function listSitesTool(context: McpToolContext) {
  const allSites = await listSites(context.db, context.key.userId);
  const allowedSites = [];
  for (const site of allSites) {
    if (await assertKeyCanAccessSite(context.db, context.key, site.id)) allowedSites.push(site);
  }

  const hasData = new Set<string>();
  if (allowedSites.length > 0) {
    const rows = await context.db
      .select({ siteId: events.siteId })
      .from(events)
      .where(
        inArray(
          events.siteId,
          allowedSites.map(({ id }) => id),
        ),
      )
      .groupBy(events.siteId);
    for (const row of rows) hasData.add(row.siteId);
  }

  return envelope(
    "all sites",
    {},
    null,
    `${allowedSites.length} accessible site${allowedSites.length === 1 ? "" : "s"}.`,
    {
      sites: allowedSites.map(({ id, name, domain, timezone }) => ({
        id,
        name,
        domain,
        timezone,
        has_data: hasData.has(id),
      })),
    },
  );
}

async function createSiteTool(context: McpToolContext, input: Record<string, unknown>) {
  requireWriteScope(context.key);
  if (context.key.siteIds !== null) {
    throw new Error(
      "Creating a site requires a write key with access to all sites. Create an all-sites key in Account → API keys.",
    );
  }

  const schema = createSiteInputSchema.extend({
    timezone: createSiteInputSchema.shape.timezone.optional(),
  });
  const parsed = schema.safeParse({
    name: input.name,
    domain: input.domain,
    timezone: input.timezone ?? "UTC",
  });
  if (!parsed.success)
    throw new Error(parsed.error.issues[0]?.message ?? "Check the site details and try again.");

  const [existingSites, plan] = await Promise.all([
    listSites(context.db, context.key.userId),
    planForUser(context.db, context.key.userId),
  ]);
  if (existingSites.length >= plan.siteLimit) {
    throw new Error(
      `Your ${plan.name} plan allows ${plan.siteLimit} site${plan.siteLimit === 1 ? "" : "s"}. Upgrade your plan or remove a site before adding another.`,
    );
  }

  try {
    const site = await (context.createSite ?? createSite)(context.db, context.key.userId, {
      ...parsed.data,
      timezone: parsed.data.timezone ?? "UTC",
    });
    if (!site) throw new Error("Could not create this site.");
    if (!(await assertKeyCanAccessSite(context.db, context.key, site.id))) {
      throw new Error("The created site is outside this key's access scope.");
    }
    return envelope("all time", {}, null, `Created ${site.name} (${site.domain}).`, {
      site: {
        id: site.id,
        name: site.name,
        domain: site.domain,
        timezone: site.timezone,
        has_data: false,
      },
    });
  } catch (error) {
    if (error instanceof DomainValidationError) throw new Error(error.message);
    throw error;
  }
}

async function getInstallInstructionsTool(context: McpToolContext, input: Record<string, unknown>) {
  const siteId = requiredString(input.site_id, "site_id");
  const framework = requiredString(input.framework, "framework") as McpFramework;
  const site = await accessibleSite(context.db, context.key, siteId);
  const instructions = installSnippet(site.id, framework, cleanOrigin(context.trackerUrl));
  const checkoutSnippet = [
    "// Browser: send the anonymous visitor ID to your checkout endpoint.",
    "const revtrailVid = window.trail?.visitorId();",
    'await fetch("/api/checkout", {',
    '  method: "POST",',
    '  headers: { "Content-Type": "application/json" },',
    "  body: JSON.stringify({ revtrail_vid: revtrailVid }),",
    "});",
    "",
    "// Server: include it in Dodo checkout metadata.",
    "const { revtrail_vid: revtrailVid } = await request.json();",
    "const checkout = await client.checkoutSessions.create({",
    '  product_cart: [{ product_id: "prod_123", quantity: 1 }],',
    `  metadata: { site_id: ${JSON.stringify(site.id)}, ...(revtrailVid ? { revtrail_vid: revtrailVid } : {}) },`,
    "});",
  ].join("\n");

  return envelope(
    "all time",
    {},
    null,
    `Install tracking for ${site.domain} in ${instructions.file}.`,
    {
      site_id: site.id,
      framework,
      snippet: instructions.snippet,
      file: instructions.file,
      where: instructions.where,
      track_example: 'trail.track("signup", { plan: "starter" });',
      dodo_checkout_example: checkoutSnippet,
      checkout_note:
        "Add this on the server where you create a Dodo checkout. The tracker provides revtrail_vid through trail.visitorId(); never send Dodo API credentials to the browser.",
    },
  );
}

async function verifyInstallTool(context: McpToolContext, input: Record<string, unknown>) {
  const siteId = requiredString(input.site_id, "site_id");
  const waitSeconds = parseWaitSeconds(input.wait_seconds);
  await accessibleSite(context.db, context.key, siteId);
  const startedAt = Date.now();
  let last = await getInstallStatus(context.db, siteId, context.now?.() ?? new Date());
  while (!last.ok && Date.now() - startedAt < waitSeconds * 1000) {
    await (context.sleep ?? defaultSleep)(
      Math.min(1000, waitSeconds * 1000 - (Date.now() - startedAt)),
    );
    last = await getInstallStatus(context.db, siteId, context.now?.() ?? new Date());
  }

  const hint = last.ok
    ? "A pageview arrived. The script is installed and sending data."
    : "No pageview arrived yet. Check the site ID, add the tracker origin to script-src and connect-src in your CSP, add data-allow-localhost for localhost, disable ad blockers, and confirm the page is deployed.";
  return envelope(
    "last 24 hours",
    { events: "count", timestamp: "ISO 8601" },
    null,
    last.ok
      ? "Install verified: Revtrail received a pageview."
      : "No pageview arrived during the verification window.",
    {
      site_id: siteId,
      ok: last.ok,
      last_event_at: last.lastEventAt,
      last_path: last.lastPath,
      events_last_24h: last.eventsLast24Hours,
      hint,
    },
  );
}

async function verifyEventTool(context: McpToolContext, input: Record<string, unknown>) {
  const siteId = requiredString(input.site_id, "site_id");
  const name = requiredString(input.name, "name");
  if (!/^[\w .:-]{1,64}$/.test(name)) {
    throw new Error(
      "name must be 64 characters or fewer and use letters, numbers, spaces, underscore, period, colon, or hyphen.",
    );
  }
  const waitSeconds = parseWaitSeconds(input.wait_seconds);
  await accessibleSite(context.db, context.key, siteId);
  const startedAt = Date.now();
  let last = await getCustomEventStatus(context.db, siteId, name, context.now?.() ?? new Date());
  while (!last.ok && Date.now() - startedAt < waitSeconds * 1000) {
    await (context.sleep ?? defaultSleep)(
      Math.min(1000, waitSeconds * 1000 - (Date.now() - startedAt)),
    );
    last = await getCustomEventStatus(context.db, siteId, name, context.now?.() ?? new Date());
  }

  return envelope(
    "last 24 hours",
    { events: "count", timestamp: "ISO 8601" },
    null,
    last.ok
      ? `Verified custom event “${name}”.`
      : `No “${name}” event arrived during the verification window.`,
    {
      site_id: siteId,
      name,
      ok: last.ok,
      last_event_at: last.lastEventAt,
      last_path: last.lastPath,
      events_last_24h: last.eventsLast24Hours,
      hint: last.ok
        ? "The custom event arrived."
        : `Call trail.track(${JSON.stringify(name)}) after the action succeeds, then check the site ID, CSP, localhost setting, ad blockers, and that the page is deployed.`,
    },
  );
}

async function connectPaymentsTool(context: McpToolContext, input: Record<string, unknown>) {
  const siteId = requiredString(input.site_id, "site_id");
  const provider = requiredString(input.provider, "provider");
  if (provider !== "dodo") throw new Error("Unsupported provider. Choose dodo.");
  const site = await accessibleSite(context.db, context.key, siteId);
  requireWriteScope(context.key);

  const webhookUrl = `${cleanOrigin(context.appUrl)}/api/webhooks/dodo/${site.id}`;
  return envelope("all time", {}, null, `Dodo webhook setup is ready for ${site.domain}.`, {
    site_id: site.id,
    provider,
    webhook_url: webhookUrl,
    steps: [
      "In Dodo Payments, open Developer → Webhooks and add an endpoint using the URL above.",
      "Subscribe to payment.succeeded and refund.succeeded events, then create the endpoint.",
      "Copy the endpoint signing secret from its Overview tab and paste it into this site's Dodo integration in the Revtrail dashboard. Do not paste it into this MCP client or project code.",
      "Pass trail.visitorId() from the browser to your server, then add revtrail_vid to the Dodo checkout metadata as shown below.",
    ],
    metadata_example: [
      "// Browser: pass this value in the request that starts checkout.",
      "const revtrailVid = window.trail?.visitorId();",
      'await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ revtrail_vid: revtrailVid }) });',
      "",
      "// Server: read the value and include it in Dodo metadata.",
      "const { revtrail_vid: revtrailVid } = await request.json();",
      "const session = await client.checkoutSessions.create({",
      '  product_cart: [{ product_id: "prod_123", quantity: 1 }],',
      `  metadata: { site_id: ${JSON.stringify(site.id)}, ...(revtrailVid ? { revtrail_vid: revtrailVid } : {}) },`,
      "});",
    ].join("\n"),
    secret_note:
      "Revtrail never asks for the Dodo signing secret in MCP. Paste it in the site's Revtrail dashboard integration form.",
  });
}

async function getOverviewTool(context: McpToolContext, input: Record<string, unknown>) {
  const { site, rangeKey, range } = await readScope(context, input);
  const data = await getOverviewData(context.db, site.id, range, site.timezone);
  const kpis = metricsFromOverview(data.kpis);
  return envelope(
    range.label,
    overviewUnits(),
    kpis,
    `${kpis.visitors?.current ?? 0} visitors and ${kpis.pageviews?.current ?? 0} pageviews in ${range.label.toLowerCase()}.`,
    {
      site_id: site.id,
      range: rangeKey,
      metrics: kpis,
    },
  );
}

async function getSourcesTool(context: McpToolContext, input: Record<string, unknown>) {
  const { site, rangeKey, range } = await readScope(context, input);
  const [channels, referrers, utmSource, utmMedium, utmCampaign] = await Promise.all([
    getSourceReport(context.db, site.id, range, { kind: "channels", limit: 10 }),
    getSourceReport(context.db, site.id, range, { kind: "referrers", limit: 10 }),
    getSourceReport(context.db, site.id, range, { kind: "utm", utmField: "source", limit: 10 }),
    getSourceReport(context.db, site.id, range, { kind: "utm", utmField: "medium", limit: 10 }),
    getSourceReport(context.db, site.id, range, { kind: "utm", utmField: "campaign", limit: 10 }),
  ]);
  const top = (report: typeof channels) =>
    report.items.map(({ name, visitors, sessions: sessionCount, visitorChange }) => ({
      name,
      visitors,
      sessions: sessionCount,
      visitor_change_percent: visitorChange,
    }));
  return envelope(
    range.label,
    { visitors: "unique people", sessions: "sessions", visitor_change_percent: "%" },
    null,
    `Top sources for ${range.label.toLowerCase()}: ${channels.items[0]?.name ?? "no source data yet"}.`,
    {
      site_id: site.id,
      range: rangeKey,
      channels: top(channels),
      referrers: top(referrers),
      utm: { source: top(utmSource), medium: top(utmMedium), campaign: top(utmCampaign) },
    },
  );
}

async function getPagesTool(context: McpToolContext, input: Record<string, unknown>) {
  const { site, rangeKey, range } = await readScope(context, input);
  const data = await getOverviewData(context.db, site.id, range, site.timezone);
  const pages = (panel: "pages" | "entryPages" | "exitPages") =>
    data.panels[panel].slice(0, 10).map(({ label, count: itemCount, visitors, share }) => ({
      path: label,
      count: itemCount,
      visitors,
      share_percent: Math.round(share * 1000) / 10,
    }));
  return envelope(
    range.label,
    { count: "pageviews or sessions", visitors: "unique people", share_percent: "%" },
    null,
    `Showing the top pages for ${range.label.toLowerCase()}.`,
    {
      site_id: site.id,
      range: rangeKey,
      top_pages: pages("pages"),
      entry_pages: pages("entryPages"),
      exit_pages: pages("exitPages"),
    },
  );
}

async function getEventsTool(context: McpToolContext, input: Record<string, unknown>) {
  const { site, rangeKey, range } = await readScope(context, input);
  const overview = await getEventsOverview(context.db, site.id, range, 10);
  const eventItems = overview.events.map(
    ({ name, count: eventCount, uniqueVisitors, previousCount }) => ({
      name,
      count: eventCount,
      visitors: uniqueVisitors,
      conversion_rate_percent:
        overview.totalVisitors > 0
          ? roundPercent((uniqueVisitors / overview.totalVisitors) * 100)
          : 0,
      previous_count: previousCount,
      change_percent: percentChange(eventCount, previousCount),
    }),
  );
  return envelope(
    range.label,
    {
      events: "count",
      visitors: "unique people",
      conversion_rate_percent: "%",
      average_time_on_page_ms: "milliseconds",
    },
    null,
    `${eventItems.length} custom event${eventItems.length === 1 ? "" : "s"} recorded in ${range.label.toLowerCase()}.`,
    {
      site_id: site.id,
      range: rangeKey,
      total_visitors: overview.totalVisitors,
      average_time_on_page_ms: overview.averageTimeOnPageMs,
      events: eventItems,
    },
  );
}

async function getRevenueTool(context: McpToolContext, input: Record<string, unknown>) {
  const { site, rangeKey, range } = await readScope(context, input);
  const data = await getRevenueDashboardData(context.db, site.id, range, site.timezone);
  const transactions = data.currencies.reduce((total, item) => total + item.events, 0);
  const totals = {
    currency: data.currency,
    amount_minor: data.revenue.current,
    previous_amount_minor: data.revenue.previous,
    change_percent: data.revenue.change,
    transactions,
    paying_customers: data.payingCustomers.current,
    previous_paying_customers: data.payingCustomers.previous,
  };
  const comparisons = {
    previous_period: { from: range.prevFrom.toISOString(), to: range.prevTo.toISOString() },
    revenue: data.revenue,
    paying_customers: data.payingCustomers,
  };
  return envelope(
    range.label,
    {
      amount_minor: "minor currency units",
      currency: "ISO 4217",
      transactions: "revenue events",
      paying_customers: "unique visitors",
    },
    comparisons,
    `${transactions} attributed payment event${transactions === 1 ? "" : "s"} from ${data.payingCustomers.current} paying visitor${data.payingCustomers.current === 1 ? "" : "s"} in ${range.label.toLowerCase()}.`,
    {
      site_id: site.id,
      range: rangeKey,
      totals,
      currencies: data.currencies
        .slice(0, 10)
        .map(({ currency, current, previous, events: count }) => ({
          currency,
          amount_minor: current,
          previous_amount_minor: previous,
          transactions: count,
        })),
      by_source: data.sources
        .slice(0, 10)
        .map(({ channel, referrer, revenue, payingCustomers }) => ({
          channel,
          referrer,
          amount_minor: revenue,
          paying_customers: payingCustomers,
        })),
    },
  );
}

async function comparePeriodsTool(context: McpToolContext, input: Record<string, unknown>) {
  const { site, rangeKey, range } = await readScope(context, input);
  const kpis = await getOverviewKpis(context.db, site.id, range);
  const metrics = metricsFromOverview(kpis);
  return envelope(
    range.label,
    overviewUnits(),
    metrics,
    `Compared ${range.label.toLowerCase()} with the previous matching period.`,
    {
      site_id: site.id,
      range: rangeKey,
      current_period: {
        label: range.label,
        from: range.from.toISOString(),
        to: range.to.toISOString(),
      },
      previous_period: {
        label: `Previous ${range.label.toLowerCase()}`,
        from: range.prevFrom.toISOString(),
        to: range.prevTo.toISOString(),
      },
      metrics,
    },
  );
}

async function getRealtimeTool(context: McpToolContext, input: Record<string, unknown>) {
  const { site, rangeKey } = await readScope(context, input);
  const snapshot = await getRealtimeSnapshot(context.db, site.id, site.createdAt, site.timezone);
  return envelope(
    "last 30 minutes",
    {
      online_visitors: "unique visitors active in the last 5 minutes",
      pageviews: "count",
      timestamp: "ISO 8601",
    },
    null,
    `${snapshot.onlineVisitors} visitor${snapshot.onlineVisitors === 1 ? "" : "s"} online; ${snapshot.pageviews} pageviews in the last 30 minutes.`,
    {
      site_id: site.id,
      requested_range: rangeKey,
      online_visitors: snapshot.onlineVisitors,
      pageviews: snapshot.pageviews,
      pageview_minutes: snapshot.pageviewMinutes.map(({ label, count: value }) => ({
        label,
        count: value,
      })),
      top_pages: snapshot.topPages.slice(0, 10),
      top_sources: snapshot.topSources.slice(0, 10),
      recent_events: snapshot.events
        .slice(0, 10)
        .map(({ type, path, name, ts }) => ({ type, path, name, at: ts })),
      updated_at: snapshot.updatedAt,
    },
  );
}

async function readScope(context: McpToolContext, input: Record<string, unknown>) {
  const siteId = requiredString(input.site_id, "site_id");
  const rangeKey = parseRange(input.range);
  const site = await accessibleSite(context.db, context.key, siteId);
  const range = getDateRange(rangeKey, site.timezone, context.now?.() ?? new Date());
  return { site, rangeKey, range };
}

function metricsFromOverview(kpis: Awaited<ReturnType<typeof getOverviewKpis>>): MetricComparison {
  const percentMetric = (current: number | null, previous: number | null) => ({
    current: current === null ? null : roundPercent(current * 100),
    previous: previous === null ? null : roundPercent(previous * 100),
    change: current === null || previous === null ? null : roundPercent((current - previous) * 100),
  });
  return {
    visitors: metric(kpis.visitors.current, kpis.visitors.previous),
    pageviews: metric(kpis.pageviews.current, kpis.pageviews.previous),
    sessions: metric(kpis.sessions.current, kpis.sessions.previous),
    bounce_rate_percent: percentMetric(kpis.bounceRate.current, kpis.bounceRate.previous),
    average_session_duration_ms: metric(kpis.avgDuration.current, kpis.avgDuration.previous),
  };
}

function metric(current: number | null, previous: number | null): MetricValue {
  return {
    current,
    previous,
    change: current === null || previous === null ? null : current - previous,
  };
}

function overviewUnits() {
  return {
    visitors: "unique people",
    pageviews: "pageviews",
    sessions: "sessions",
    bounce_rate_percent: "%; change is percentage points",
    average_session_duration_ms: "milliseconds",
  };
}

function envelope(
  period: string,
  units: Record<string, string>,
  comparisons: unknown,
  summary: string,
  data: Record<string, unknown>,
) {
  return { period, units, comparisons, summary, ...data };
}

function requireWriteScope(key: VerifiedApiKey) {
  if (key.scope !== "write") {
    throw new Error("This key is read-only — create a write key in Account → API keys.");
  }
}

function requiredString(value: unknown, name: string) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${name} is required.`);
  return value.trim();
}

function parseWaitSeconds(value: unknown) {
  if (value === undefined) return 10;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 30) {
    throw new Error("wait_seconds must be a whole number from 0 to 30.");
  }
  return value;
}

function parseRange(value: unknown): McpRange {
  if (
    value === "today" ||
    value === "yesterday" ||
    value === "7d" ||
    value === "30d" ||
    value === "90d"
  )
    return value;
  throw new Error('range must be "today", "yesterday", "7d", "30d", or "90d".');
}

function roundPercent(value: number) {
  return Math.round(value * 10) / 10;
}

function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return roundPercent(((current - previous) / previous) * 100);
}

function cleanOrigin(value: string) {
  return new URL(value).origin;
}

function installSnippet(siteId: string, framework: McpFramework, trackerOrigin: string) {
  const tag = `<script defer src="${trackerOrigin}/trail.js" data-site="${siteId}"></script>`;
  const jsxTag = `<script defer src="${trackerOrigin}/trail.js" data-site="${siteId}" />`;
  const snippets: Record<McpFramework, { file: string; where: string; snippet: string }> = {
    html: { file: "index.html", where: "Inside the document <head>.", snippet: tag },
    "nextjs-app": {
      file: "app/layout.tsx",
      where: "Inside the root layout's <head> element.",
      snippet: `export default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="en">\n      <head>${jsxTag}</head>\n      <body>{children}</body>\n    </html>\n  );\n}`,
    },
    "nextjs-pages": {
      file: "pages/_document.tsx",
      where: "Inside the shared <Head> in the custom Document component.",
      snippet: `import { Html, Head, Main, NextScript } from "next/document";\n\nexport default function Document() {\n  return (\n    <Html lang="en">\n      <Head>${jsxTag}</Head>\n      <body><Main /><NextScript /></body>\n    </Html>\n  );\n}`,
    },
    "react-vite": {
      file: "index.html",
      where: "Inside the document <head>, before the app mount element.",
      snippet: tag,
    },
    astro: {
      file: "src/layouts/BaseLayout.astro",
      where: "Inside the shared layout's <head>.",
      snippet: tag,
    },
    vue: {
      file: "index.html",
      where: "Inside the document <head> in the file with the app mount element.",
      snippet: tag,
    },
    nuxt: {
      file: "nuxt.config.ts",
      where: "Add the tracker to app.head.script in the Nuxt configuration.",
      snippet: `export default defineNuxtConfig({\n  app: {\n    head: {\n      script: [{ src: "${trackerOrigin}/trail.js", defer: true, "data-site": "${siteId}" }],\n    },\n  },\n});`,
    },
    sveltekit: {
      file: "src/app.html",
      where: "Inside the <head> template, before %sveltekit.head%.",
      snippet: tag,
    },
    wordpress: {
      file: "functions.php",
      where: "Add to the active theme's functions.php or a site-specific plugin.",
      snippet: `add_action('wp_head', function () {\n    ?>\n    ${tag}\n    <?php\n});`,
    },
    other: { file: "your root HTML template", where: "Inside the document <head>.", snippet: tag },
  };
  const result = snippets[framework];
  if (!result) throw new Error("Unsupported framework. Choose one of the listed framework values.");
  return result;
}

async function getInstallStatus(db: Database, siteId: string, now: Date) {
  const from = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const [row] = await db
    .select({
      count: count(),
      lastEventAt: sql<Date | null>`max(${events.ts})`,
      lastPath: sql<string | null>`(array_agg(${events.path} order by ${events.ts} desc))[1]`,
    })
    .from(events)
    .where(
      and(
        eq(events.siteId, siteId),
        eq(events.type, "pageview"),
        gte(events.ts, new Date(from)),
        lt(events.ts, now),
      ),
    );
  return {
    ok: Number(row?.count ?? 0) > 0,
    eventsLast24Hours: Number(row?.count ?? 0),
    lastEventAt: row?.lastEventAt ? toIsoString(row.lastEventAt) : null,
    lastPath: row?.lastPath ?? null,
  };
}

async function getCustomEventStatus(db: Database, siteId: string, name: string, now: Date) {
  const from = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const [row] = await db
    .select({
      count: count(),
      lastEventAt: sql<Date | null>`max(${events.ts})`,
      lastPath: sql<string | null>`(array_agg(${events.path} order by ${events.ts} desc))[1]`,
    })
    .from(events)
    .where(
      and(
        eq(events.siteId, siteId),
        eq(events.type, "custom"),
        eq(events.name, name),
        gte(events.ts, new Date(from)),
        lt(events.ts, now),
      ),
    );
  return {
    ok: Number(row?.count ?? 0) > 0,
    eventsLast24Hours: Number(row?.count ?? 0),
    lastEventAt: row?.lastEventAt ? toIsoString(row.lastEventAt) : null,
    lastPath: row?.lastPath ?? null,
  };
}

function toIsoString(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function listUserApiKeys(db: Database, userId: string) {
  const [keys, ownedSites] = await Promise.all([
    db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        prefix: apiKeys.prefix,
        scope: apiKeys.scope,
        siteIds: apiKeys.siteIds,
        createdAt: apiKeys.createdAt,
        lastUsedAt: apiKeys.lastUsedAt,
        revokedAt: apiKeys.revokedAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.userId, userId))
      .orderBy(desc(apiKeys.createdAt)),
    db
      .select({ id: sites.id, name: sites.name, domain: sites.domain })
      .from(sites)
      .where(eq(sites.ownerId, userId)),
  ]);
  const siteById = new Map(ownedSites.map((site) => [site.id, site]));

  return keys.map((key) => ({
    ...key,
    createdAt: key.createdAt.toISOString(),
    lastUsedAt: key.lastUsedAt?.toISOString() ?? null,
    revokedAt: key.revokedAt?.toISOString() ?? null,
    sites:
      key.siteIds === null
        ? ownedSites.map(({ id, name, domain }) => ({ id, name, domain }))
        : key.siteIds.flatMap((id) => {
            const site = siteById.get(id);
            return site ? [{ id, name: site.name, domain: site.domain }] : [];
          }),
    siteScope: key.siteIds === null ? "All sites" : "Selected sites",
  }));
}

export function mcpRangeFromKey(value: string): McpRange {
  return parseRange(value);
}
