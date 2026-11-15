// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

type SentPayload = {
  site: string;
  type: string;
  hostname: string;
  path: string;
  visitorId: string;
  sessionId: string;
  name?: string;
  userId?: string;
};

const nativePushState = window.history.pushState.bind(window.history);
const nativeReplaceState = window.history.replaceState.bind(window.history);

function sentPayloads(beacon: ReturnType<typeof vi.fn>) {
  return beacon.mock.calls.map(([, body]) => JSON.parse(body as string) as SentPayload);
}

async function loadBrowserApi() {
  vi.resetModules();
  return import("../src/index");
}

beforeEach(() => {
  window.history.pushState = nativePushState;
  window.history.replaceState = nativeReplaceState;
  window.history.replaceState({}, "", "/pricing?utm_source=mail&token=private#secret");
  document.title = "Pricing";
  localStorage.clear();
  delete window.trail;
});

describe("browser entry", () => {
  it("sends a pageview with the trail payload fields and tracks custom and identify events", async () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
    const sdk = await loadBrowserApi();

    sdk.init({
      site: "site_test",
      endpoint: "https://collector.test/collect",
      allowLocalhost: true,
    });
    sdk.track("signup", { plan: "pro" });
    sdk.identify("user_123");

    const payloads = sentPayloads(beacon);
    expect(beacon.mock.calls[0]?.[0]).toBe("https://collector.test/collect");
    expect(payloads[0]).toMatchObject({
      site: "site_test",
      type: "pageview",
      hostname: "localhost",
      path: "/pricing",
    });
    expect(payloads[0]).toHaveProperty("visitorId");
    expect(payloads[0]).toHaveProperty("sessionId");
    expect(JSON.stringify(payloads[0])).not.toContain("private");
    expect(JSON.stringify(payloads[0])).not.toContain("secret");
    expect(payloads[1]).toMatchObject({ type: "custom", name: "signup" });
    expect(payloads[2]).toMatchObject({ type: "identify", userId: "user_123" });
  });

  it("does not track twice when init is called more than once", async () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
    const sdk = await loadBrowserApi();

    sdk.init({ site: "site_test", allowLocalhost: true });
    sdk.init({ site: "site_test", allowLocalhost: true });

    expect(sentPayloads(beacon).filter((payload) => payload.type === "pageview")).toHaveLength(1);
  });

  it("delegates to an existing script-tag API without sending a second pageview", async () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
    const scriptTrack = vi.fn();
    const scriptIdentify = vi.fn();
    const scriptVisitorId = vi.fn(() => "visitor_from_script");
    window.trail = {
      track: scriptTrack,
      identify: scriptIdentify,
      visitorId: scriptVisitorId,
    };
    const sdk = await loadBrowserApi();

    sdk.init({ site: "site_test", allowLocalhost: true });
    sdk.track("signup", { plan: "pro" });
    sdk.identify("user_123");

    expect(scriptTrack).toHaveBeenCalledWith("signup", { plan: "pro" });
    expect(scriptIdentify).toHaveBeenCalledWith("user_123");
    expect(sdk.visitorId()).toBe("visitor_from_script");
    expect(beacon).not.toHaveBeenCalled();
  });

  it("tracks App Router history commits from next/navigation", async () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
    const sdk = await loadBrowserApi();

    sdk.init({ site: "site_test", allowLocalhost: true });

    // Next's App Router wraps pushState and forwards internal __NA entries to
    // the function it captured when the router mounted.
    const appRouterOriginalPush = window.history.pushState.bind(window.history);
    window.history.pushState = (data, unused, url) => {
      if (data?.__NA || data?._N) return appRouterOriginalPush(data, unused, url);
      return appRouterOriginalPush({ ...data, __NA: true }, unused, url);
    };
    window.history.pushState({ __NA: true }, "", "/account?token=private");

    expect(sentPayloads(beacon).filter((payload) => payload.type === "pageview")).toHaveLength(2);
    expect(sentPayloads(beacon).at(-1)?.path).toBe("/account");
  });
});
