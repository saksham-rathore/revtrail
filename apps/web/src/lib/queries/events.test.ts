import { describe, expect, it } from "vitest";
import { percentChange } from "@/lib/queries/events";

describe("event helpers", () => {
  it("calculates rounded percent change", () => {
    expect(percentChange(12, 10)).toBe(20);
    expect(percentChange(7, 10)).toBe(-30);
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(4, 0)).toBeNull();
  });
});
