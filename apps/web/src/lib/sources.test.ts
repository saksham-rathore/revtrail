import { describe, expect, it } from "vitest";
import {
  AI_ASSISTANT_HOSTS,
  buildAiAssistantHostConditionSql,
  buildChannelCaseSql,
  classifySessionChannel,
  EMAIL_REFERRER_HOSTS,
  EMAIL_UTM_MEDIUMS,
  formatPercentChange,
  friendlySourceName,
  isAiAssistantHost,
  PAID_UTM_MEDIUMS,
  percentChange,
  SEARCH_REFERRER_HOSTS,
  SOCIAL_REFERRER_HOSTS,
} from "@/lib/sources";

describe("source channel classification", () => {
  it.each([
    ["paid medium wins over referrer", { referrerHost: "chatgpt.com", utmMedium: "CPC" }, "Paid"],
    ["click id is paid", { clickId: "gclid" }, "Paid"],
    ["email medium wins over social", { referrerHost: "x.com", utmMedium: "newsletter" }, "Email"],
    ["email host", { referrerHost: "mail.google.com" }, "Email"],
    ["AI assistant host", { referrerHost: "www.chatgpt.com" }, "AI assistants"],
    ["social host", { referrerHost: "news.ycombinator.com" }, "Social"],
    ["search country domain", { referrerHost: "www.google.co.uk" }, "Search"],
    ["other referrer", { referrerHost: "docs.partner.test" }, "Referral"],
    ["unattributed session", {}, "Direct"],
    ["unknown tagged session", { utmSource: "partner", utmMedium: "affiliate" }, "Other"],
  ] as const)("classifies %s", (_label, session, expected) => {
    expect(classifySessionChannel(session)).toBe(expected);
  });

  it("generates the CASE in the same precedence order as the JavaScript classifier", () => {
    const expression = buildChannelCaseSql();
    const positions = [
      "'Paid'",
      "'Email'",
      "'AI assistants'",
      "'Social'",
      "'Search'",
      "'Referral'",
      "'Direct'",
      "'Other'",
    ].map((label) => expression.indexOf(label));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
    for (const medium of PAID_UTM_MEDIUMS) expect(expression).toContain(`'${medium}'`);
    for (const medium of EMAIL_UTM_MEDIUMS) expect(expression).toContain(`'${medium}'`);
    for (const host of [...EMAIL_REFERRER_HOSTS, ...AI_ASSISTANT_HOSTS, ...SOCIAL_REFERRER_HOSTS]) {
      expect(expression).toContain(`'${host}'`);
    }
    for (const host of SEARCH_REFERRER_HOSTS) {
      expect(expression).toContain(host.endsWith(".*") ? host.slice(0, -2) : `'${host}'`);
    }
    expect(expression).toContain("click_id");
    expect(expression).toContain("utm_content");
  });

  it("keeps the AI assistant report tied to its referrer hosts", () => {
    expect(isAiAssistantHost("www.chatgpt.com")).toBe(true);
    expect(isAiAssistantHost("example.test")).toBe(false);
    expect(buildAiAssistantHostConditionSql()).toContain("'chatgpt.com'");
    expect(classifySessionChannel({ referrerHost: "chatgpt.com", utmMedium: "cpc" })).toBe("Paid");
  });
});

describe("source labels and change", () => {
  it.each([
    ["x.com", "X (Twitter)"],
    ["www.news.ycombinator.com", "Hacker News"],
    ["chatgpt.com", "ChatGPT"],
    ["gemini.google.com", "Gemini"],
    ["www.google.co.uk", "Google"],
    ["example.test", "example.test"],
  ])("uses the friendly name for %s", (host, expected) => {
    expect(friendlySourceName(host)).toBe(expected);
  });

  it.each([
    [150, 100, 50],
    [75, 100, -25],
    [0, 0, 0],
    [0, 20, -100],
    [5, 0, null],
  ])("calculates change from %s to %s", (current, previous, expected) => {
    expect(percentChange(current, previous)).toBe(expected);
  });

  it("labels a new source and formats signed percentages", () => {
    expect(formatPercentChange(null)).toBe("New");
    expect(formatPercentChange(24.6)).toBe("+25%");
    expect(formatPercentChange(-3.2)).toBe("-3%");
    expect(formatPercentChange(0)).toBe("0%");
  });
});
