import { describe, expect, it } from "vitest";
import { identify, init, track, visitorId } from "../src/index";

describe("server rendering safety", () => {
  it("makes browser API calls safe no-ops without a DOM", () => {
    expect(typeof window).toBe("undefined");
    expect(() => init({ site: "site_test" })).not.toThrow();
    expect(() => track("signup")).not.toThrow();
    expect(() => identify("user_123")).not.toThrow();
    expect(visitorId()).toBe("");
  });
});
