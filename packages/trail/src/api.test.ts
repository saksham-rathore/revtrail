// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { installApi } from "./api";
import type { PageContext, TrailPayload } from "./types";

describe("public API queue", () => {
  it("replays calls queued by the pre-load function stub", () => {
    type Stub = ((...args: unknown[]) => void) & { q?: IArguments[] };
    const queue: IArguments[] = [];
    const stub = function (..._args: unknown[]) {
      queue.push(arguments);
    } as Stub;
    stub.q = queue;
    (window as any).trail = stub;
    stub("track", "signup");

    const sent: TrailPayload[] = [];
    const context: PageContext = {
      hostname: "shop.test",
      path: "/",
      pathKey: "/",
      screenWidth: 1200,
    };
    installApi(
      "site_123",
      "https://e.test/collect",
      {
        visitorId: () => "visitor",
        sessionId: () => "session",
      },
      () => context,
      (_endpoint, payload) => sent.push(payload),
    );

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: "custom", name: "signup" });
  });

  it("dispatches custom events when called after installation", () => {
    const sent: TrailPayload[] = [];
    const context: PageContext = {
      hostname: "shop.test",
      path: "/",
      pathKey: "/",
      screenWidth: 1200,
    };
    installApi(
      "site_123",
      "https://e.test/collect",
      {
        visitorId: () => "visitor",
        sessionId: () => "session",
      },
      () => context,
      (_endpoint, payload) => sent.push(payload),
    );

    const trail = (window as any).trail;
    expect(typeof trail).toBe("function");
    expect(typeof trail.track).toBe("function");
    expect(typeof trail.identify).toBe("function");
    expect(() => trail("track", "x")).not.toThrow();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: "custom", name: "x" });
    expect(trail.visitorId()).toBe("visitor");
  });

  it("ignores unknown dispatcher commands", () => {
    const sent: TrailPayload[] = [];
    const context: PageContext = {
      hostname: "shop.test",
      path: "/",
      pathKey: "/",
      screenWidth: 1200,
    };
    installApi(
      "site_123",
      "https://e.test/collect",
      {
        visitorId: () => "visitor",
        sessionId: () => "session",
      },
      () => context,
      (_endpoint, payload) => sent.push(payload),
    );

    expect(() => (window as any).trail("unknown", "x")).not.toThrow();
    expect(sent).toHaveLength(0);
  });
});
