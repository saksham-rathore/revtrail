// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { shouldSkip } from "./config";

describe("collection opt-outs", () => {
  it("skips localhost unless the script explicitly allows it", () => {
    expect(shouldSkip(false, "localhost", "http:", false, false)).toBe(true);
    expect(shouldSkip(false, "shop.localhost", "https:", false, false)).toBe(true);
    expect(shouldSkip(true, "localhost", "http:", false, false)).toBe(false);
  });
});
