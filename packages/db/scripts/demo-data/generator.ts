import type { NewEvent, NewSession, NewVisitor } from "@revtrail/db/schema";

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const SITE_ID = "site_demo";
const HOSTNAME = "demo.revtrail.app";

export const SOURCE_TARGETS = {
  direct: 28,
  google: 22,
  x: 10,
  chatgpt: 5,
  perplexity: 2,
  hacker_news: 4,
  reddit: 4,
  github: 4,
  linkedin: 3,
  product_hunt: 2,
  newsletter: 6,
  google_ads: 4,
  dev_to: 1.5,
  indie_hackers: 1.5,
  bing: 1.5,
  duckduckgo: 1.5,
} as const;

type Source = keyof typeof SOURCE_TARGETS;
type Attribution = Pick<
  NewSession,
  | "referrer"
  | "referrerHost"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
  | "utmTerm"
  | "utmContent"
  | "clickId"
>;

type Page = { path: string; title: string };
type VisitorDraft = { row: NewVisitor; firstSeenAt: Date; hasReturn: boolean };
type SessionDraft = {
  row: NewSession;
  events: NewEvent[];
  lastEventAt: Date;
  pageviewPaths: string[];
};
type PaidTransaction = {
  session: SessionDraft;
  occurredAt: Date;
  amount: number;
  plan: string;
  paymentId: string;
};

export type DemoData = {
  visitors: NewVisitor[];
  sessions: NewSession[];
  events: NewEvent[];
};

export type DemoGeneratorOptions = {
  seed?: number;
  now?: Date;
};

export function sourceForSession(
  session: Pick<NewSession, "referrerHost" | "utmSource" | "utmMedium">,
): Source {
  if (session.utmSource === "newsletter") return "newsletter";
  if (session.utmSource === "google" && session.utmMedium === "cpc") return "google_ads";
  if (session.utmSource === "google") return "google";

  const host = session.referrerHost?.toLowerCase().replace(/^www\./, "");
  const sources: Record<string, Source> = {
    "x.com": "x",
    "twitter.com": "x",
    "chatgpt.com": "chatgpt",
    "chat.openai.com": "chatgpt",
    "perplexity.ai": "perplexity",
    "news.ycombinator.com": "hacker_news",
    "reddit.com": "reddit",
    "github.com": "github",
    "linkedin.com": "linkedin",
    "producthunt.com": "product_hunt",
    "dev.to": "dev_to",
    "indiehackers.com": "indie_hackers",
    "bing.com": "bing",
    "duckduckgo.com": "duckduckgo",
  };
  return host ? (sources[host] ?? (host.endsWith("google.com") ? "google" : "direct")) : "direct";
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function uuidV4(random: () => number): string {
  const bytes = new Uint8Array(16);
  for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(random() * 256);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function weighted<T>(random: () => number, choices: ReadonlyArray<readonly [T, number]>): T {
  const total = choices.reduce((sum, [, weight]) => sum + weight, 0);
  let value = random() * total;
  for (const [choice, weight] of choices) {
    value -= weight;
    if (value < 0) return choice;
  }
  return choices[choices.length - 1]![0];
}

function dateAt(timestamp: number): Date {
  return new Date(timestamp);
}

function utcDayStart(timestamp: number): number {
  const date = new Date(timestamp);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function dayOffset(timestamp: number, todayStart: number): number {
  return Math.max(0, Math.min(89, Math.floor((timestamp - (todayStart - 89 * DAY_MS)) / DAY_MS)));
}

const pages: Page[] = [
  { path: "/", title: "Revtrail — Product analytics for indie SaaS" },
  { path: "/pricing", title: "Simple, predictable pricing — Revtrail" },
  { path: "/features", title: "Product analytics that stays out of your way — Revtrail" },
  { path: "/blog", title: "The Revtrail blog" },
  { path: "/blog/indie-saas-analytics", title: "A practical guide to indie SaaS analytics" },
  { path: "/blog/measure-activation", title: "How to measure activation without a data team" },
  { path: "/blog/privacy-first-analytics", title: "Privacy-first analytics for small teams" },
  { path: "/blog/saas-conversion-metrics", title: "The SaaS conversion metrics worth tracking" },
  { path: "/blog/understanding-retention", title: "A clear way to understand customer retention" },
  {
    path: "/blog/product-led-growth",
    title: "Product-led growth metrics for your first 1,000 users",
  },
  {
    path: "/blog/analytics-without-cookies",
    title: "Useful analytics without third-party cookies",
  },
  { path: "/blog/launch-day-checklist", title: "A calm launch-day analytics checklist" },
  { path: "/docs", title: "Revtrail documentation" },
  { path: "/docs/installation", title: "Install Revtrail" },
  { path: "/docs/events", title: "Track custom events" },
  { path: "/docs/identifying-users", title: "Identify signed-in users" },
  { path: "/docs/utm-attribution", title: "Campaign and UTM attribution" },
  { path: "/docs/privacy", title: "Data collection and privacy" },
  { path: "/docs/dashboards", title: "Read your analytics dashboard" },
  { path: "/signup", title: "Create your Revtrail account" },
  { path: "/login", title: "Log in to Revtrail" },
  { path: "/changelog", title: "What’s new in Revtrail" },
  { path: "/checkout", title: "Start your Revtrail plan" },
];

const entryPageWeights: ReadonlyArray<readonly [number, number]> = [
  [0, 43],
  [1, 12],
  [2, 8],
  [3, 9],
  [4, 2.5],
  [5, 2],
  [6, 1.5],
  [7, 1.5],
  [8, 1.5],
  [9, 1.5],
  [10, 1.5],
  [11, 1.5],
  [12, 3],
  [13, 0.8],
  [14, 0.7],
  [15, 0.5],
  [16, 0.5],
  [17, 0.5],
  [18, 0.5],
  [19, 1],
  [20, 0.7],
  [21, 3],
  [22, 2],
];

const nextPageWeights: ReadonlyArray<readonly [number, number]> = [
  [0, 14],
  [1, 20],
  [2, 14],
  [3, 8],
  [4, 3],
  [5, 3],
  [6, 2],
  [7, 2],
  [8, 2],
  [9, 2],
  [10, 2],
  [11, 2],
  [12, 11],
  [13, 3],
  [14, 2],
  [15, 2],
  [16, 2],
  [17, 2],
  [18, 2],
  [19, 3],
  [20, 1],
  [21, 3],
];

type Country = {
  code: string;
  weight: number;
  region: string;
  cities: string[];
  languages: string[];
};
const countries: Country[] = [
  {
    code: "US",
    weight: 32,
    region: "California",
    cities: ["San Francisco", "New York", "Austin", "Seattle", "Chicago", "Boston"],
    languages: ["en-US", "en-US", "en-US", "es-US"],
  },
  {
    code: "IN",
    weight: 12,
    region: "Karnataka",
    cities: ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Pune"],
    languages: ["en-IN", "en-IN", "hi-IN"],
  },
  {
    code: "GB",
    weight: 7,
    region: "England",
    cities: ["London", "Manchester", "Bristol", "Edinburgh"],
    languages: ["en-GB"],
  },
  {
    code: "DE",
    weight: 6,
    region: "Berlin",
    cities: ["Berlin", "Munich", "Hamburg", "Cologne"],
    languages: ["de-DE", "en-GB"],
  },
  {
    code: "CA",
    weight: 4,
    region: "Ontario",
    cities: ["Toronto", "Vancouver", "Montreal", "Ottawa"],
    languages: ["en-CA", "fr-CA"],
  },
  {
    code: "FR",
    weight: 3,
    region: "Île-de-France",
    cities: ["Paris", "Lyon", "Bordeaux", "Lille"],
    languages: ["fr-FR", "en-GB"],
  },
  {
    code: "BR",
    weight: 3,
    region: "São Paulo",
    cities: ["São Paulo", "Rio de Janeiro", "Curitiba", "Florianópolis"],
    languages: ["pt-BR"],
  },
  {
    code: "NL",
    weight: 2,
    region: "North Holland",
    cities: ["Amsterdam", "Rotterdam", "Utrecht"],
    languages: ["nl-NL", "en-GB"],
  },
  {
    code: "AU",
    weight: 2,
    region: "New South Wales",
    cities: ["Sydney", "Melbourne", "Brisbane", "Perth"],
    languages: ["en-AU"],
  },
  {
    code: "JP",
    weight: 4,
    region: "Tokyo",
    cities: ["Tokyo", "Osaka", "Fukuoka"],
    languages: ["ja-JP", "en-GB"],
  },
  {
    code: "ES",
    weight: 4,
    region: "Community of Madrid",
    cities: ["Madrid", "Barcelona", "Valencia"],
    languages: ["es-ES"],
  },
  {
    code: "IT",
    weight: 3,
    region: "Lombardy",
    cities: ["Milan", "Rome", "Turin"],
    languages: ["it-IT"],
  },
  {
    code: "MX",
    weight: 3,
    region: "Mexico City",
    cities: ["Mexico City", "Guadalajara", "Monterrey"],
    languages: ["es-MX"],
  },
  { code: "SG", weight: 2, region: "Central Region", cities: ["Singapore"], languages: ["en-SG"] },
  {
    code: "SE",
    weight: 2,
    region: "Stockholm County",
    cities: ["Stockholm", "Gothenburg"],
    languages: ["sv-SE", "en-GB"],
  },
  { code: "IE", weight: 2, region: "Leinster", cities: ["Dublin", "Cork"], languages: ["en-IE"] },
  { code: "PL", weight: 2, region: "Masovian", cities: ["Warsaw", "Kraków"], languages: ["pl-PL"] },
  {
    code: "CH",
    weight: 2,
    region: "Zürich",
    cities: ["Zürich", "Geneva", "Basel"],
    languages: ["de-CH", "fr-CH", "en-GB"],
  },
  {
    code: "NZ",
    weight: 1,
    region: "Auckland",
    cities: ["Auckland", "Wellington"],
    languages: ["en-NZ"],
  },
  { code: "KR", weight: 1, region: "Seoul", cities: ["Seoul", "Busan"], languages: ["ko-KR"] },
  { code: "PT", weight: 1, region: "Lisbon", cities: ["Lisbon", "Porto"], languages: ["pt-PT"] },
  {
    code: "NO",
    weight: 1,
    region: "Oslo",
    cities: ["Oslo", "Bergen"],
    languages: ["nb-NO", "en-GB"],
  },
  {
    code: "DK",
    weight: 1,
    region: "Hovedstaden",
    cities: ["Copenhagen"],
    languages: ["da-DK", "en-GB"],
  },
];

function pickCountry(random: () => number): Country {
  return weighted(
    random,
    countries.map((country) => [country, country.weight] as const),
  );
}

type DeviceProfile = {
  device: "desktop" | "mobile" | "tablet";
  browser: string;
  os: string;
  width: number;
};
function deviceProfile(random: () => number): DeviceProfile {
  const device = weighted(random, [
    ["desktop", 62],
    ["mobile", 34],
    ["tablet", 4],
  ] as const);
  if (device === "desktop") {
    const os = weighted(random, [
      ["Windows", 48],
      ["macOS", 31],
      ["Linux", 14],
      ["Chrome OS", 7],
    ] as const);
    const browser =
      os === "Windows"
        ? weighted(random, [
            ["Chrome", 58],
            ["Edge", 22],
            ["Firefox", 15],
            ["Opera", 5],
          ] as const)
        : os === "macOS"
          ? weighted(random, [
              ["Safari", 52],
              ["Chrome", 34],
              ["Firefox", 10],
              ["Edge", 4],
            ] as const)
          : os === "Linux"
            ? weighted(random, [
                ["Chrome", 52],
                ["Firefox", 35],
                ["Edge", 8],
                ["Opera", 5],
              ] as const)
            : weighted(random, [
                ["Chrome", 90],
                ["Edge", 5],
                ["Firefox", 5],
              ] as const);
    return { device, browser, os, width: Math.round(1280 + random() * 640) };
  }
  if (device === "mobile") {
    const os = weighted(random, [
      ["iOS", 58],
      ["Android", 42],
    ] as const);
    const browser =
      os === "iOS"
        ? weighted(random, [
            ["Mobile Safari", 78],
            ["Chrome", 22],
          ] as const)
        : weighted(random, [
            ["Chrome", 78],
            ["Samsung Internet", 18],
            ["Firefox", 4],
          ] as const);
    return { device, browser, os, width: Math.round(360 + random() * 70) };
  }
  const os = weighted(random, [
    ["iOS", 50],
    ["Android", 46],
    ["Chrome OS", 4],
  ] as const);
  const browser =
    os === "iOS"
      ? weighted(random, [
          ["Mobile Safari", 82],
          ["Chrome", 18],
        ] as const)
      : weighted(random, [
          ["Chrome", 82],
          ["Samsung Internet", 14],
          ["Firefox", 4],
        ] as const);
  return { device, browser, os, width: Math.round(768 + random() * 400) };
}

function sourceAttribution(
  random: () => number,
  day: number,
): { source: Source; attribution: Attribution } {
  const weights: Record<Source, number> = { ...SOURCE_TARGETS };
  // Two launch spikes put more of that day's visits through the launch source.
  if (day === 56) weights.hacker_news = 28;
  if (day === 76) weights.product_hunt = 20;
  const source = weighted(random, Object.entries(weights) as Array<[Source, number]>);
  const referrers: Partial<Record<Source, readonly [string, string]>> = {
    google: ["https://www.google.com/search", "google.com"],
    x: ["https://x.com/", "x.com"],
    chatgpt: ["https://chatgpt.com/", "chatgpt.com"],
    perplexity: ["https://www.perplexity.ai/", "perplexity.ai"],
    hacker_news: ["https://news.ycombinator.com/", "news.ycombinator.com"],
    reddit: ["https://www.reddit.com/r/SaaS/", "reddit.com"],
    github: ["https://github.com/", "github.com"],
    linkedin: ["https://www.linkedin.com/feed/", "linkedin.com"],
    product_hunt: ["https://www.producthunt.com/", "producthunt.com"],
    dev_to: ["https://dev.to/", "dev.to"],
    indie_hackers: ["https://www.indiehackers.com/", "indiehackers.com"],
    bing: ["https://www.bing.com/search", "bing.com"],
    duckduckgo: ["https://duckduckgo.com/", "duckduckgo.com"],
  };

  if (source === "direct")
    return {
      source,
      attribution: {
        referrer: null,
        referrerHost: null,
        utmSource: null,
        utmMedium: null,
        utmCampaign: null,
        utmTerm: null,
        utmContent: null,
        clickId: null,
      },
    };
  if (source === "newsletter") {
    return {
      source,
      attribution: {
        referrer: null,
        referrerHost: null,
        utmSource: "newsletter",
        utmMedium: "email",
        utmCampaign: `weekly-${String(Math.floor(day / 7) + 1).padStart(2, "0")}`,
        utmTerm: null,
        utmContent: null,
        clickId: null,
      },
    };
  }
  if (source === "google_ads") {
    return {
      source,
      attribution: {
        referrer: null,
        referrerHost: null,
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: "indie-saas-analytics",
        utmTerm: "product analytics for saas",
        utmContent: "text-ad",
        clickId: "gclid",
      },
    };
  }
  const [referrer, referrerHost] = referrers[source]!;
  return {
    source,
    attribution: {
      referrer,
      referrerHost,
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      utmTerm: null,
      utmContent: null,
      clickId: null,
    },
  };
}

function pageviewCount(random: () => number): number {
  if (random() < 0.45) return 1;
  return weighted(random, [
    [2, 5],
    [3, 10],
    [4, 15],
    [5, 20],
    [6, 20],
    [7, 17],
    [8, 13],
  ] as const);
}

function pageAt(index: number): Page {
  return pages[index] ?? pages[0]!;
}

function sampleDuration(random: () => number): number {
  const sigma = 0.72;
  const normal =
    Math.sqrt(-2 * Math.log(Math.max(random(), Number.EPSILON))) * Math.cos(2 * Math.PI * random());
  return Math.max(
    3_000,
    Math.min(900_000, Math.round(Math.exp(Math.log(40_000) + sigma * normal))),
  );
}

function createEvent(
  random: () => number,
  session: NewSession,
  ts: Date,
  type: NewEvent["type"],
  path: string,
  fields: Partial<Pick<NewEvent, "name" | "title" | "durationMs" | "props">> = {},
): NewEvent {
  return {
    eventId: uuidV4(random),
    siteId: SITE_ID,
    sessionId: session.sessionId,
    visitorId: session.visitorId,
    ts,
    type,
    name: fields.name ?? null,
    hostname: HOSTNAME,
    path,
    title: fields.title ?? null,
    durationMs: fields.durationMs ?? null,
    props: fields.props ?? null,
    revenueAmount: null,
    currency: null,
    paymentId: null,
  };
}

function makeSession(
  random: () => number,
  visitorId: string,
  startedAtMs: number,
  nowMs: number,
  day: number,
  recent: boolean,
  options: { conversionPath?: string; engagementChance?: number } = {},
): SessionDraft {
  const count = options.conversionPath
    ? 1
    : recent
      ? Math.min(3, pageviewCount(random))
      : pageviewCount(random);
  const entryIndex = weighted(random, entryPageWeights);
  const profile = deviceProfile(random);
  const country = pickCountry(random);
  const campaign = sourceAttribution(random, day);
  const sessionId = uuidV4(random);
  const pathIndices = [entryIndex];
  while (pathIndices.length < count) pathIndices.push(weighted(random, nextPageWeights));
  const pageviewPaths = options.conversionPath
    ? [options.conversionPath]
    : pathIndices.map((pageIndex) => pageAt(pageIndex).path);
  const entryPath = pageviewPaths[0] ?? pageAt(entryIndex).path;
  const row: NewSession = {
    siteId: SITE_ID,
    sessionId,
    visitorId,
    startedAt: dateAt(startedAtMs),
    lastSeen: dateAt(startedAtMs),
    entryPath,
    exitPath: pageviewPaths.at(-1) ?? entryPath,
    pageviews: count,
    ...campaign.attribution,
    country: country.code,
    region: country.region,
    city: country.cities[Math.floor(random() * country.cities.length)] ?? country.cities[0]!,
    device: profile.device,
    browser: profile.browser,
    os: profile.os,
    screenWidth: profile.width,
    lang: country.languages[Math.floor(random() * country.languages.length)] ?? "en-US",
  };

  const events: NewEvent[] = [];
  let timestamp = Math.min(startedAtMs, nowMs);
  let lastEventAt = timestamp;
  for (let index = 0; index < pageviewPaths.length; index += 1) {
    const path = pageviewPaths[index]!;
    const page = pages.find((entry) => entry.path === path) ?? pages[0]!;
    const pageviewFields: Partial<Pick<NewEvent, "title">> = { title: page.title };
    const pageviewAt = Math.min(timestamp, nowMs);
    events.push(createEvent(random, row, dateAt(pageviewAt), "pageview", path, pageviewFields));
    const durationMs = recent ? Math.min(sampleDuration(random), 20_000) : sampleDuration(random);
    const engagementAt = Math.min(pageviewAt + durationMs, nowMs);
    if (random() < (options.engagementChance ?? 0.4)) {
      events.push(
        createEvent(random, row, dateAt(engagementAt), "engagement", path, { durationMs }),
      );
      lastEventAt = engagementAt;
    } else {
      lastEventAt = pageviewAt;
    }
    timestamp = Math.min(
      engagementAt +
        (recent ? 2_000 + Math.floor(random() * 5_000) : 4_000 + Math.floor(random() * 18_000)),
      nowMs,
    );
  }
  row.lastSeen = dateAt(lastEventAt);
  return { row, events, lastEventAt: dateAt(lastEventAt), pageviewPaths };
}

function chooseDistinct<T>(random: () => number, values: T[], count: number): T[] {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other]!, shuffled[index]!];
  }
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

function addCustomEvent(
  random: () => number,
  session: SessionDraft,
  name: string,
  path: string,
  nowMs: number,
  props?: Record<string, string | number | boolean>,
): Date {
  const eventTime = Math.min(nowMs, session.lastEventAt.getTime() + 250);
  const event = createEvent(random, session.row, dateAt(eventTime), "custom", path, {
    name,
    ...(props ? { props } : {}),
  });
  session.events.push(event);
  session.lastEventAt = dateAt(Math.max(session.lastEventAt.getTime(), eventTime));
  session.row.lastSeen = session.lastEventAt;
  return session.lastEventAt;
}

function addIdentifyEvent(random: () => number, session: SessionDraft, nowMs: number): Date {
  const eventTime = Math.min(nowMs, session.lastEventAt.getTime() + 250);
  session.events.push(createEvent(random, session.row, dateAt(eventTime), "identify", "/signup"));
  session.lastEventAt = dateAt(Math.max(session.lastEventAt.getTime(), eventTime));
  session.row.lastSeen = session.lastEventAt;
  return session.lastEventAt;
}

function addRevenueEvent(
  random: () => number,
  session: SessionDraft,
  occurredAt: Date,
  amount: number,
  paymentId: string,
  name: "payment" | "refund",
  plan: string,
  originalPaymentId?: string,
): NewEvent {
  return {
    ...createEvent(random, session.row, occurredAt, "revenue", session.row.entryPath, {
      name,
      props: { plan, ...(originalPaymentId ? { originalPaymentId } : {}) },
    }),
    revenueAmount: amount,
    currency: "USD",
    paymentId,
  };
}

function addMonthsOnSameDay(timestamp: number, months: number): number {
  const original = new Date(timestamp);
  const targetMonth = original.getUTCMonth() + months;
  const firstOfTargetMonth = new Date(
    Date.UTC(
      original.getUTCFullYear(),
      targetMonth,
      1,
      original.getUTCHours(),
      original.getUTCMinutes(),
      original.getUTCSeconds(),
      original.getUTCMilliseconds(),
    ),
  );
  const lastDayOfMonth = new Date(
    Date.UTC(firstOfTargetMonth.getUTCFullYear(), firstOfTargetMonth.getUTCMonth() + 1, 0),
  ).getUTCDate();
  firstOfTargetMonth.setUTCDate(Math.min(original.getUTCDate(), lastDayOfMonth));
  return firstOfTargetMonth.getTime();
}

function createTransactionSession(
  random: () => number,
  sessionsByVisitor: Map<string, SessionDraft[]>,
  visitorId: string,
  occurredAtMs: number,
  nowMs: number,
  path: "/pricing" | "/signup" | "/checkout",
): SessionDraft {
  const pageviewToRevenueMs = 15_000 + Math.floor(random() * 105_000);
  const startedAtMs = occurredAtMs - pageviewToRevenueMs;
  const session = makeSession(
    random,
    visitorId,
    startedAtMs,
    nowMs,
    dayOffset(startedAtMs, utcDayStart(nowMs)),
    false,
    { conversionPath: path, engagementChance: 0 },
  );
  const visitorSessions = sessionsByVisitor.get(visitorId);
  if (!visitorSessions) throw new Error(`Missing sessions for visitor ${visitorId}.`);
  visitorSessions.push(session);
  return session;
}

function addTransactionRevenue(
  random: () => number,
  session: SessionDraft,
  occurredAtMs: number,
  amount: number,
  paymentId: string,
  name: "payment" | "refund",
  plan: string,
  originalPaymentId?: string,
): NewEvent {
  const event = addRevenueEvent(
    random,
    session,
    dateAt(occurredAtMs),
    amount,
    paymentId,
    name,
    plan,
    originalPaymentId,
  );
  session.events.push(event);
  session.lastEventAt = event.ts;
  session.row.lastSeen = event.ts;
  return event;
}

function conversionWeight(source: Source): number {
  if (
    source === "newsletter" ||
    source === "google" ||
    source === "google_ads" ||
    source === "hacker_news"
  )
    return 3;
  if (source === "x" || source === "reddit" || source === "linkedin" || source === "product_hunt")
    return 0.45;
  return 1;
}

function addDemoRevenue(
  random: () => number,
  visitorDrafts: VisitorDraft[],
  sessionsByVisitor: Map<string, SessionDraft[]>,
  nowMs: number,
): void {
  const candidates = visitorDrafts.flatMap((visitor) => {
    const firstSession = sessionsByVisitor.get(visitor.row.visitorId)?.[0];
    if (!firstSession || firstSession.row.startedAt.getTime() >= nowMs - 60 * MINUTE_MS) return [];
    const source = sourceForSession(firstSession.row);
    return [
      {
        session: firstSession,
        score: -Math.log(Math.max(random(), Number.EPSILON)) / conversionWeight(source),
      },
    ];
  });
  const payingCount = Math.round(visitorDrafts.length * 0.025);
  const payingSessions = candidates
    .sort((left, right) => left.score - right.score)
    .slice(0, payingCount)
    .map(({ session }) => session);
  const transactions: PaidTransaction[] = [];
  const visitorById = new Map(visitorDrafts.map((visitor) => [visitor.row.visitorId, visitor.row]));
  const paymentPaths = ["/pricing", "/signup", "/checkout"] as const;

  for (const session of payingSessions) {
    const visitorId = session.row.visitorId;
    const firstSessionAt = session.row.startedAt.getTime();
    const plan = weighted(random, [
      ["Starter", 50],
      ["Pro", 35],
      ["Lifetime", 15],
    ] as const);
    const amount = plan === "Starter" ? 900 : plan === "Pro" ? 2_900 : 14_900;
    const earliestPaymentAt = firstSessionAt + 5 * MINUTE_MS;
    const latestPaymentAt = Math.min(nowMs - 30 * MINUTE_MS, firstSessionAt + 8 * DAY_MS);
    const firstPaymentAt =
      latestPaymentAt <= earliestPaymentAt
        ? latestPaymentAt
        : earliestPaymentAt + Math.floor(random() * (latestPaymentAt - earliestPaymentAt));
    const paymentDates = [firstPaymentAt];
    if (plan !== "Lifetime" && random() < 0.5) {
      for (let month = 1; ; month += 1) {
        const renewalAt = addMonthsOnSameDay(firstPaymentAt, month);
        if (renewalAt > nowMs - 30 * MINUTE_MS) break;
        paymentDates.push(renewalAt);
      }
    }

    for (const [index, timestamp] of paymentDates.entries()) {
      const occurredAt = dateAt(timestamp);
      const paymentSession = createTransactionSession(
        random,
        sessionsByVisitor,
        visitorId,
        timestamp,
        nowMs,
        paymentPaths[Math.floor(random() * paymentPaths.length)] ?? "/pricing",
      );
      const paymentId = `demo-payment:${uuidV4(random)}`;
      const event = addTransactionRevenue(
        random,
        paymentSession,
        timestamp,
        amount,
        paymentId,
        "payment",
        plan,
      );
      if (index > 0) event.props = { plan, renewal: index };
      const visitor = visitorById.get(visitorId);
      if (visitor && event.ts > visitor.lastSeen) visitor.lastSeen = event.ts;
      transactions.push({ session: paymentSession, occurredAt, amount, plan, paymentId });
      // The event itself represents the payment; renewal number stays in props for demo detail.
    }
  }

  const refundCount = Math.round(transactions.length * 0.03);
  const refundableTransactions = transactions.filter(
    (transaction) => transaction.occurredAt.getTime() <= nowMs - DAY_MS - 30 * MINUTE_MS,
  );
  const refunds = chooseDistinct(random, refundableTransactions, refundCount);
  for (const transaction of refunds) {
    const originalAt = transaction.occurredAt.getTime();
    const earliestRefundAt = originalAt + DAY_MS;
    const latestRefundAt = Math.min(originalAt + 10 * DAY_MS, nowMs - 30 * MINUTE_MS);
    const refundAt =
      earliestRefundAt + Math.floor(random() * (latestRefundAt - earliestRefundAt + 1));
    const visitorId = transaction.session.row.visitorId;
    const refundSession = createTransactionSession(
      random,
      sessionsByVisitor,
      visitorId,
      refundAt,
      nowMs,
      "/checkout",
    );
    const refundEvent = addTransactionRevenue(
      random,
      refundSession,
      refundAt,
      -transaction.amount,
      `refund:${uuidV4(random)}`,
      "refund",
      transaction.plan,
      transaction.session.events.at(-1)?.paymentId ?? transaction.paymentId,
    );
    const visitor = visitorById.get(visitorId);
    if (visitor && refundEvent.ts > visitor.lastSeen) visitor.lastSeen = refundEvent.ts;
  }
}

function finishVisitor(
  random: () => number,
  visitorDrafts: VisitorDraft[],
  sessionsByVisitor: Map<string, SessionDraft[]>,
  allEvents: NewEvent[],
  nowMs: number,
): void {
  const visitorIndices = visitorDrafts.map((_, index) => index);
  const signupCount = Math.round(visitorDrafts.length * 0.03);
  const upgradeCount = Math.round(visitorDrafts.length * 0.05);
  const newsletterCount = Math.round(visitorDrafts.length * 0.02);
  const docsSearchCount = Math.round(visitorDrafts.length * 0.04);
  const signups = chooseDistinct(random, visitorIndices, signupCount);
  const upgrades = chooseDistinct(random, visitorIndices, upgradeCount);
  const newsletters = chooseDistinct(random, visitorIndices, newsletterCount);
  const docsSearches = chooseDistinct(random, visitorIndices, docsSearchCount);
  const trials = chooseDistinct(random, signups, Math.round(visitorDrafts.length * 0.015));
  const touched = new Map<number, Date>();

  const targetSession = (visitorIndex: number): SessionDraft | undefined => {
    const visitorId = visitorDrafts[visitorIndex]!.row.visitorId;
    const visitorSessions = sessionsByVisitor.get(visitorId);
    return visitorSessions?.at(-1);
  };

  const apply = (
    indices: number[],
    name: string,
    path: string,
    props?: (visitorIndex: number) => Record<string, string | number | boolean>,
  ) => {
    for (const visitorIndex of indices) {
      const session = targetSession(visitorIndex);
      if (!session) continue;
      const timestamp = addCustomEvent(random, session, name, path, nowMs, props?.(visitorIndex));
      const current = touched.get(visitorIndex);
      if (!current || timestamp > current) touched.set(visitorIndex, timestamp);
    }
  };

  apply(signups, "signup", "/signup", () => ({ plan: random() < 0.78 ? "free" : "pro" }));
  for (const visitorIndex of signups) {
    const session = targetSession(visitorIndex);
    if (!session) continue;
    const visitorId = visitorDrafts[visitorIndex]!.row.visitorId;
    const userId = `demo_customer_${visitorId.slice(0, 12)}`;
    const timestamp = addIdentifyEvent(random, session, nowMs);
    const current = touched.get(visitorIndex);
    if (!current || timestamp > current) touched.set(visitorIndex, timestamp);
    visitorDrafts[visitorIndex]!.row.userId = userId;
  }
  apply(upgrades, "clicked_upgrade", "/pricing");
  apply(trials, "trial_started", "/signup", () => ({ plan: "pro" }));
  apply(newsletters, "newsletter_subscribed", "/blog");
  apply(docsSearches, "docs_search", "/docs", () => ({
    query: weighted(random, [
      ["install the javascript tracker", 4],
      ["how to identify signed-in users", 3],
      ["set up utm attribution", 3],
      ["track a custom event", 4],
      ["privacy and data retention", 2],
    ] as const),
  }));

  addDemoRevenue(random, visitorDrafts, sessionsByVisitor, nowMs);

  for (const [visitorIndex, timestamp] of touched) {
    const draft = visitorDrafts[visitorIndex]!;
    if (timestamp > draft.row.lastSeen) draft.row.lastSeen = timestamp;
  }
  for (const sessions of sessionsByVisitor.values()) {
    for (const session of sessions) allEvents.push(...session.events);
  }
}

/** Generates collector-shaped demo rows from a seed and a fixed point in time. */
export function generateDemoData(options: DemoGeneratorOptions = {}): DemoData {
  const random = createRandom(options.seed ?? 20261115);
  const now = options.now ? new Date(options.now.getTime()) : new Date();
  if (Number.isNaN(now.getTime()))
    throw new Error("The demo data generator requires a valid now date.");
  const nowMs = now.getTime();
  const todayStart = utcDayStart(nowMs);
  const startOfWindow = todayStart - 89 * DAY_MS;
  const visitorDrafts: VisitorDraft[] = [];
  const sessionsByVisitor = new Map<string, SessionDraft[]>();

  for (let day = 0; day < 90; day += 1) {
    const dayStart = startOfWindow + day * DAY_MS;
    const isWeekend = new Date(dayStart).getUTCDay() === 0 || new Date(dayStart).getUTCDay() === 6;
    const trend = 1 + 0.6 * (day / 89);
    const spike = day === 56 ? 1.38 : day === 76 ? 1.3 : day === 24 ? 1.18 : 1;
    const seasonal = isWeekend ? 0.65 : 1;
    const dailyVisitors = Math.max(
      120,
      Math.round(190 * trend * seasonal * spike * (0.92 + random() * 0.16)),
    );
    const endOfDay =
      day === 89 ? Math.max(dayStart, nowMs - 2 * 60 * MINUTE_MS) : dayStart + DAY_MS;
    const availableMs = Math.max(1, endOfDay - dayStart);

    for (let index = 0; index < dailyVisitors; index += 1) {
      const visitorId = uuidV4(random);
      const firstSessionStart = dayStart + Math.floor(random() * availableMs);
      const session = makeSession(random, visitorId, firstSessionStart, nowMs, day, false);
      const visitor: NewVisitor = {
        siteId: SITE_ID,
        visitorId,
        firstSeen: session.row.startedAt,
        lastSeen: session.row.lastSeen,
        userId: null,
        firstReferrerHost: session.row.referrerHost,
        firstUtmSource: session.row.utmSource,
        firstUtmMedium: session.row.utmMedium,
        firstUtmCampaign: session.row.utmCampaign,
      };
      visitorDrafts.push({
        row: visitor,
        firstSeenAt: session.row.startedAt,
        hasReturn: random() < 0.6,
      });
      sessionsByVisitor.set(visitorId, [session]);
    }
  }

  const recentCandidates = visitorDrafts
    .map((draft, index) => ({ draft, index }))
    .filter(({ draft }) => draft.hasReturn && draft.firstSeenAt.getTime() < nowMs - DAY_MS)
    .map(({ index }) => index);
  const recentReturns = new Set(
    chooseDistinct(random, recentCandidates, Math.min(32, recentCandidates.length)),
  );
  const returnVisitors = visitorDrafts
    .map((draft, index) => ({ draft, index }))
    .filter(({ draft }) => draft.hasReturn);

  for (const { draft, index } of returnVisitors) {
    const visitorId = draft.row.visitorId;
    const firstSession = sessionsByVisitor.get(visitorId)![0]!;
    let startedAtMs: number;
    const recent = recentReturns.has(index);
    if (recent) {
      startedAtMs = nowMs - Math.round((5 + random() * 24) * MINUTE_MS);
    } else {
      const lower = firstSession.row.startedAt.getTime() + 60 * MINUTE_MS;
      const upper = nowMs - 60 * MINUTE_MS;
      if (lower >= upper) continue;
      startedAtMs = lower + Math.floor(random() * (upper - lower));
    }
    const day = dayOffset(startedAtMs, todayStart);
    const session = makeSession(random, visitorId, startedAtMs, nowMs, day, recent);
    sessionsByVisitor.get(visitorId)!.push(session);
    if (session.row.lastSeen > draft.row.lastSeen) draft.row.lastSeen = session.row.lastSeen;
  }

  const allEvents: NewEvent[] = [];
  finishVisitor(random, visitorDrafts, sessionsByVisitor, allEvents, nowMs);

  const visitors = visitorDrafts.map(({ row }) => row);
  const sessions = [...sessionsByVisitor.values()].flatMap((items) => items.map(({ row }) => row));
  const events = allEvents;
  return { visitors, sessions, events };
}
