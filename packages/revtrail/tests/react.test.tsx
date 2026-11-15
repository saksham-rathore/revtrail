// @vitest-environment happy-dom
import { act, createElement, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const nativePushState = window.history.pushState.bind(window.history);
const nativeReplaceState = window.history.replaceState.bind(window.history);

describe("React entry", () => {
  beforeEach(() => {
    window.history.pushState = nativePushState;
    window.history.replaceState = nativeReplaceState;
    window.history.replaceState({}, "", "/react");
    delete window.trail;
    localStorage.clear();
  });

  it("renders null and initializes once in an effect, including Strict Mode", async () => {
    vi.resetModules();
    const { Revtrail } = await import("../src/react");
    const { IS_REACT_ACT_ENVIRONMENT } = globalThis as typeof globalThis & {
      IS_REACT_ACT_ENVIRONMENT?: boolean;
    };
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

    expect(
      renderToStaticMarkup(createElement(Revtrail, { site: "site_react", allowLocalhost: true })),
    ).toBe("");

    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
    const host = document.createElement("div");
    const root = createRoot(host);
    await act(async () => {
      root.render(
        createElement(
          StrictMode,
          null,
          createElement(Revtrail, { site: "site_react", proxy: true, allowLocalhost: true }),
        ),
      );
    });

    expect(host.innerHTML).toBe("");
    expect(beacon).toHaveBeenCalledTimes(1);
    expect(beacon.mock.calls[0]?.[0]).toBe("/_rt/collect");
    await act(async () => root.unmount());
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT });
  });
});
