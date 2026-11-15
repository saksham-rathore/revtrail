export const PAID_UTM_MEDIUMS = ["cpc", "ppc", "paid", "paidsocial"] as const;
export const EMAIL_UTM_MEDIUMS = ["email", "newsletter"] as const;

export const EMAIL_REFERRER_HOSTS = [
  "mail.google.com",
  "outlook.live.com",
  "outlook.office.com",
  "mail.yahoo.com",
  "mail.aol.com",
  "proton.me",
  "protonmail.com",
  "icloud.com",
] as const;

export const AI_ASSISTANT_HOSTS = [
  "chatgpt.com",
  "chat.openai.com",
  "perplexity.ai",
  "claude.ai",
  "gemini.google.com",
  "copilot.microsoft.com",
  "you.com",
  "phind.com",
] as const;

export const SOCIAL_REFERRER_HOSTS = [
  "x.com",
  "twitter.com",
  "t.co",
  "linkedin.com",
  "lnkd.in",
  "facebook.com",
  "instagram.com",
  "reddit.com",
  "youtube.com",
  "threads.net",
  "bsky.app",
  "news.ycombinator.com",
  "producthunt.com",
] as const;

export const SEARCH_REFERRER_HOSTS = [
  "google.*",
  "bing.com",
  "duckduckgo.com",
  "yahoo.com",
  "yandex.*",
  "baidu.com",
  "ecosia.org",
  "search.brave.com",
] as const;

export const SOURCE_CHANNELS = [
  "Paid",
  "Email",
  "AI assistants",
  "Social",
  "Search",
  "Referral",
  "Direct",
  "Other",
] as const;

export type SourceChannel = (typeof SOURCE_CHANNELS)[number];
export type UtmField = "source" | "medium" | "campaign" | "term" | "content";

export type SessionAttribution = {
  referrerHost?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  clickId?: string | null;
};

const FRIENDLY_SOURCE_NAMES: Record<string, string> = {
  "x.com": "X (Twitter)",
  "twitter.com": "X (Twitter)",
  "t.co": "X (Twitter)",
  "linkedin.com": "LinkedIn",
  "lnkd.in": "LinkedIn",
  "facebook.com": "Facebook",
  "instagram.com": "Instagram",
  "reddit.com": "Reddit",
  "youtube.com": "YouTube",
  "threads.net": "Threads",
  "bsky.app": "Bluesky",
  "news.ycombinator.com": "Hacker News",
  "producthunt.com": "Product Hunt",
  "chatgpt.com": "ChatGPT",
  "chat.openai.com": "ChatGPT",
  "perplexity.ai": "Perplexity",
  "claude.ai": "Claude",
  "gemini.google.com": "Gemini",
  "copilot.microsoft.com": "Copilot",
  "you.com": "You.com",
  "phind.com": "Phind",
  "google.com": "Google",
  "bing.com": "Bing",
  "duckduckgo.com": "DuckDuckGo",
  "yahoo.com": "Yahoo",
  "baidu.com": "Baidu",
  "ecosia.org": "Ecosia",
  "search.brave.com": "Brave Search",
};

export function normalizeReferrerHost(host: string | null | undefined): string | null {
  const normalized =
    host
      ?.trim()
      .toLowerCase()
      .replace(/^www\./, "") ?? "";
  return normalized || null;
}

export function isAiAssistantHost(host: string | null | undefined): boolean {
  return matchesAnyHost(normalizeReferrerHost(host), AI_ASSISTANT_HOSTS);
}

export function buildAiAssistantHostConditionSql(column = "referrer_host"): string {
  return buildSqlHostMatch(buildNormalizedHostSql(column), AI_ASSISTANT_HOSTS);
}

export function friendlySourceName(value: string, isHost = true): string {
  const key = isHost
    ? (normalizeReferrerHost(value) ?? value.trim().toLowerCase())
    : value.trim().toLowerCase();
  if (FRIENDLY_SOURCE_NAMES[key]) return FRIENDLY_SOURCE_NAMES[key];

  for (const [domain, name] of Object.entries(FRIENDLY_SOURCE_NAMES)) {
    if (key.endsWith(`.${domain}`)) return name;
  }

  if (matchesHost(key, "google.*")) return "Google";
  if (matchesHost(key, "yandex.*")) return "Yandex";
  return value;
}

export function classifySessionChannel(session: SessionAttribution): SourceChannel {
  const host = normalizeReferrerHost(session.referrerHost);
  const medium = session.utmMedium?.trim().toLowerCase() ?? "";
  const hasClickId = Boolean(session.clickId?.trim());
  const hasUtm = [
    session.utmSource,
    session.utmMedium,
    session.utmCampaign,
    session.utmTerm,
    session.utmContent,
  ].some((value) => Boolean(value?.trim()));

  if (PAID_UTM_MEDIUMS.includes(medium as (typeof PAID_UTM_MEDIUMS)[number]) || hasClickId)
    return "Paid";
  if (
    EMAIL_UTM_MEDIUMS.includes(medium as (typeof EMAIL_UTM_MEDIUMS)[number]) ||
    matchesAnyHost(host, EMAIL_REFERRER_HOSTS)
  )
    return "Email";
  if (matchesAnyHost(host, AI_ASSISTANT_HOSTS)) return "AI assistants";
  if (matchesAnyHost(host, SOCIAL_REFERRER_HOSTS)) return "Social";
  if (matchesAnyHost(host, SEARCH_REFERRER_HOSTS)) return "Search";
  if (host) return "Referral";
  if (!hasUtm) return "Direct";
  return "Other";
}

/** Generate the channel CASE from the same lists used by classifySessionChannel. */
export function buildChannelCaseSql(): string {
  const host = buildNormalizedHostSql();
  const medium = "LOWER(BTRIM(COALESCE(utm_medium, '')))";
  const hasUtm = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]
    .map((column) => `NULLIF(BTRIM(COALESCE(${column}, '')), '') IS NOT NULL`)
    .join(" OR ");

  return [
    "CASE",
    `WHEN ${medium} IN (${quoteSqlList(PAID_UTM_MEDIUMS)}) OR NULLIF(BTRIM(COALESCE(click_id, '')), '') IS NOT NULL THEN 'Paid'`,
    `WHEN ${medium} IN (${quoteSqlList(EMAIL_UTM_MEDIUMS)}) OR ${buildSqlHostMatch(host, EMAIL_REFERRER_HOSTS)} THEN 'Email'`,
    `WHEN ${buildSqlHostMatch(host, AI_ASSISTANT_HOSTS)} THEN 'AI assistants'`,
    `WHEN ${buildSqlHostMatch(host, SOCIAL_REFERRER_HOSTS)} THEN 'Social'`,
    `WHEN ${buildSqlHostMatch(host, SEARCH_REFERRER_HOSTS)} THEN 'Search'`,
    `WHEN ${host} <> '' THEN 'Referral'`,
    `WHEN ${host} = '' AND NOT (${hasUtm}) THEN 'Direct'`,
    "ELSE 'Other'",
    "END",
  ].join("\n");
}

/** SQL equivalent of normalizeReferrerHost, used by the CASE and referrer query. */
export function buildNormalizedHostSql(column = "referrer_host"): string {
  return `LOWER(REGEXP_REPLACE(BTRIM(COALESCE(${column}, '')), '^www\\.', ''))`;
}

function matchesAnyHost(host: string | null, domains: readonly string[]): boolean {
  return Boolean(host && domains.some((domain) => matchesHost(host, domain)));
}

function matchesHost(host: string, domain: string): boolean {
  if (domain.endsWith(".*")) {
    const label = domain.slice(0, -2);
    const labels = host.split(".");
    const index = labels.indexOf(label);
    return index >= 0 && index < labels.length - 1;
  }
  return host === domain || host.endsWith(`.${domain}`);
}

function buildSqlHostMatch(hostExpression: string, domains: readonly string[]): string {
  return `(${domains
    .map((domain) => {
      if (domain.endsWith(".*")) {
        const label = domain.slice(0, -2).replaceAll("'", "''");
        return `${hostExpression} ~ '(^|\\.)${label}\\.[a-z0-9-]+(\\.[a-z0-9-]+)*$'`;
      }
      const escaped = domain.replaceAll("'", "''");
      return `(${hostExpression} = '${escaped}' OR ${hostExpression} LIKE '%.${escaped}')`;
    })
    .join(" OR ")})`;
}

function quoteSqlList(values: readonly string[]): string {
  return values.map((value) => `'${value.replaceAll("'", "''")}'`).join(", ");
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

export function formatPercentChange(change: number | null): string {
  if (change === null) return "New";
  const rounded = Math.round(change);
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}
