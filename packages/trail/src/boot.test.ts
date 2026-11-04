// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { initTrail } from "./boot";

describe("trail boot", () => {
  it("sends the pageview and installs the API with a malformed referrer", () => {
    const sent: Record<string, unknown>[] = [];
    const beacon = vi.spyOn(navigator, "sendBeacon").mockImplementation((_url, body) => {
      sent.push(JSON.parse(String(body)));
      return true;
    });
    Object.defineProperty(document, "referrer", { configurable: true, value: "not a valid URL" });
    localStorage.removeItem("trail_ignore");

    const script = document.createElement("script");
    script.setAttribute("data-site", "site_123");
    script.setAttribute("data-allow-localhost", "");
    initTrail(script);

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: "pageview" });
    expect(sent[0]).not.toHaveProperty("referrer");
    expect(typeof (window as any).trail).toBe("function");

    beacon.mockRestore();
    delete (window as any).trail;
  });
});
