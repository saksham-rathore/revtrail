// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initTrail } from "./boot";
import type { TrailPayload } from "./types";

describe("trail entry point", () => {
  beforeEach(() => {
    localStorage.clear();
    history.replaceState({}, "", "/start?utm_source=mail&token=private&gclid=secret#fragment");
    document.title = "Start page";
    Object.defineProperty(document, "referrer", {
      configurable: true,
      value: `${location.origin}/from?x=1`,
    });
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: vi.fn(() => true),
    });
  });

  it("sends safe pageviews, follows path changes, and filters bad custom props", () => {
    const beacon = navigator.sendBeacon as unknown as ReturnType<typeof vi.fn>;
    const script = document.createElement("script");
    script.src = "https://e.revtrail.app/trail.js";
    script.setAttribute("data-site", "site_123");
    script.setAttribute("data-allow-localhost", "");
    initTrail(script);

    const payloads = () =>
      beacon.mock.calls.map(([, body]) => JSON.parse(body as string) as TrailPayload);
    const initial = payloads()[0]!;
    expect(initial).toMatchObject({
      site: "site_123",
      type: "pageview",
      hostname: "localhost",
      path: "/start",
      title: "Start page",
      utm: { source: "mail" },
      clickId: "gclid",
    });
    expect(initial.referrer).toBeUndefined();
    expect(JSON.stringify(initial)).not.toContain("private");
    expect(JSON.stringify(initial)).not.toContain("secret");

    const api = (window as any).trail as { track(name: unknown, props?: unknown): void };
    api.track("signup", {
      okay: "  trimmed  ",
      invalid: null,
      ["k".repeat(65)]: true,
      long: "x".repeat(250),
    });
    const custom = payloads()[1]!;
    expect(custom).toMatchObject({
      type: "custom",
      name: "signup",
      props: { okay: "trimmed", long: "x".repeat(200) },
    });
    expect(custom.props).not.toHaveProperty("invalid");

    history.pushState({}, "", "/start#another-fragment");
    expect(payloads().filter((payload) => payload.type === "pageview")).toHaveLength(1);
    history.pushState({}, "", "/next?token=also-private");
    expect(payloads().filter((payload) => payload.type === "pageview")).toHaveLength(2);
    expect(payloads().at(-1)!.path).toBe("/next");
    expect(JSON.stringify(payloads())).not.toContain("also-private");
  });
});
