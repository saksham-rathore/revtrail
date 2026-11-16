import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const motionState = vi.hoisted(() => ({ reduced: false, inView: false }));

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>("motion/react");
  return {
    ...actual,
    useInView: () => motionState.inView,
    useReducedMotion: () => motionState.reduced,
  };
});

import {
  AgentChatVisual,
  IntegrationsOrbitVisual,
  LiveEventsVisual,
  ProxyShieldVisual,
  RealtimeMapVisual,
  RevenueBarsVisual,
  TrackingBeamVisual,
} from "./index";

const visuals = [
  ["RealtimeMapVisual", RealtimeMapVisual, "12 online now"],
  ["RevenueBarsVisual", RevenueBarsVisual, "$10,020"],
  ["IntegrationsOrbitVisual", IntegrationsOrbitVisual, "Next.js"],
  ["AgentChatVisual", AgentChatVisual, "get_revenue"],
  ["TrackingBeamVisual", TrackingBeamVisual, "2 KB gzipped"],
  ["ProxyShieldVisual", ProxyShieldVisual, "/_rt/collect"],
  ["LiveEventsVisual", LiveEventsVisual, "+$49"],
] as const;

beforeEach(() => {
  motionState.reduced = false;
  motionState.inView = false;
  vi.stubGlobal(
    "IntersectionObserver",
    class MockIntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("marketing visuals", () => {
  it.each(visuals)("renders %s to static markup", (_name, Component, expectedText) => {
    const markup = renderToStaticMarkup(createElement(Component));
    expect(markup).toContain('role="img"');
    expect(markup).toContain(expectedText);
  });

  it.each(visuals)(
    "renders %s in its reduced-motion final state",
    (_name, Component, expectedText) => {
      motionState.reduced = true;
      motionState.inView = true;
      const markup = renderToStaticMarkup(createElement(Component));
      expect(markup).toContain(expectedText);
      expect(markup).not.toMatch(/opacity:\s*0(?:;|}|"|$)/);
      expect(markup).not.toContain("visibility:hidden");
    },
  );
});
