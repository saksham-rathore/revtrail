// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { initTrail } from "./boot";

describe("blocked local storage", () => {
  it("uses in-memory identifiers and still sends a pageview", () => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new Error("private mode");
      },
    });
    const beacon = vi.fn((_url: string, _body: string) => true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
    const script = document.createElement("script");
    script.src = "https://e.revtrail.app/trail.js";
    script.setAttribute("data-site", "site_123");
    script.setAttribute("data-allow-localhost", "");

    expect(() => initTrail(script)).not.toThrow();
    const payload = JSON.parse(beacon.mock.calls[0]![1]);
    expect(payload.type).toBe("pageview");
    expect(payload.visitorId).toBeTruthy();
  });
});
