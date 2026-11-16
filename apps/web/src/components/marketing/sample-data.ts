export const marketingSampleData = {
  periods: {
    overview: "Last 14 days",
    revenue: "Last 7 days",
    revenueShort: "7d",
  },
  overview: {
    onlineVisitors: 31,
    visitors: 8_294,
    pageviews: 21_630,
    sessions: 12_250,
    previousSessions: 11_170,
    bounceRate: 38.4,
    averageDurationMs: 226_000,
    previousAverageDurationMs: 233_000,
    previousVisitors: 7_353,
    previousPageviews: 22_117,
    previousBounceRate: 40.5,
    previousRevenue: 15_997,
    visitorSeries: [430, 520, 480, 610, 590, 670, 620, 710, 780, 690, 850, 790, 930, 1020],
    previousVisitorSeries: [410, 460, 520, 490, 570, 510, 620, 600, 660, 640, 710, 680, 780, 820],
  },
  chartTicks: [
    { day: 0, label: "NOV 03", anchor: "start" },
    { day: 3, label: "NOV 06", anchor: "middle" },
    { day: 6, label: "NOV 09", anchor: "middle" },
    { day: 9, label: "NOV 12", anchor: "middle" },
    { day: 13, label: "NOV 16", anchor: "end" },
  ],
  revenueBySource: [
    {
      name: "Google",
      visitors: 3_360,
      sevenDayRevenue: 3_960,
      sevenDayCustomers: 11,
      fourteenDayRevenue: 7_560,
      fourteenDayCustomers: 21,
    },
    {
      name: "X",
      visitors: 1_620,
      sevenDayRevenue: 2_840,
      sevenDayCustomers: 8,
      fourteenDayRevenue: 4_160,
      fourteenDayCustomers: 12,
    },
    {
      name: "Newsletter",
      visitors: 1_120,
      sevenDayRevenue: 1_620,
      sevenDayCustomers: 5,
      fourteenDayRevenue: 3_100,
      fourteenDayCustomers: 9,
    },
    {
      name: "ChatGPT",
      visitors: 694,
      sevenDayRevenue: 940,
      sevenDayCustomers: 3,
      fourteenDayRevenue: 1_820,
      fourteenDayCustomers: 6,
    },
    {
      name: "Direct",
      visitors: 1_500,
      sevenDayRevenue: 660,
      sevenDayCustomers: 2,
      fourteenDayRevenue: 2_300,
      fourteenDayCustomers: 6,
    },
  ],
  pages: [
    { path: "/pricing", pageviews: 6_241 },
    { path: "/blog/attribution", pageviews: 4_308 },
    { path: "/", pageviews: 3_914 },
  ],
  recentPayment: {
    amount: 49,
    source: "Direct",
    time: "9s",
    detail: "Dodo payment received",
  },
} as const;

export const marketingSampleTotals = {
  sevenDayRevenue: marketingSampleData.revenueBySource.reduce(
    (total, source) => total + source.sevenDayRevenue,
    0,
  ),
  sevenDayCustomers: marketingSampleData.revenueBySource.reduce(
    (total, source) => total + source.sevenDayCustomers,
    0,
  ),
  fourteenDayRevenue: marketingSampleData.revenueBySource.reduce(
    (total, source) => total + source.fourteenDayRevenue,
    0,
  ),
  fourteenDayCustomers: marketingSampleData.revenueBySource.reduce(
    (total, source) => total + source.fourteenDayCustomers,
    0,
  ),
};

const numberFormatter = new Intl.NumberFormat("en-US");

export function formatSampleNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatSampleCurrency(value: number): string {
  return `$${formatSampleNumber(value)}`;
}

export function formatSampleChange(current: number, previous: number): string {
  const change = ((current - previous) / previous) * 100;
  const arrow = change >= 0 ? "↑" : "↓";
  return `${arrow} ${Math.abs(change).toFixed(1)}%`;
}

export function formatSamplePercentagePointChange(current: number, previous: number): string {
  const change = current - previous;
  const arrow = change >= 0 ? "↑" : "↓";
  return `${arrow} ${Math.abs(change).toFixed(1)} pp`;
}
