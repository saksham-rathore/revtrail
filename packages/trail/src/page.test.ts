// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { readPageContext, readPageExtras } from "./page";

describe("page extraction", () => {
  beforeEach(() => {
    history.replaceState({}, "", "/plans?token=private&utm_source=newsletter&utm_campaign=launch#secret");
    document.title = "Plans";
  });

  it("limits page fields and retains only approved query attribution", () => {
    const context = readPageContext();
    const extras = readPageExtras();
    expect(context.path).toBe("/plans");
    expect(extras.title).toBe("Plans");
    expect(extras.utm).toEqual({ source: "newsletter", campaign: "launch" });
    expect(JSON.stringify({ ...context, ...extras })).not.toContain("private");
    expect(JSON.stringify({ ...context, ...extras })).not.toContain("secret");
  });

  it("reports the click id name without including its value", () => {
    history.replaceState({}, "", "/plans?gclid=do-not-send");
    const extras = readPageExtras();
    expect(extras.clickId).toBe("gclid");
    expect(JSON.stringify(extras)).not.toContain("do-not-send");
  });

  it("omits a same-host referrer", () => {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      value: `${location.origin}/previous?private=1#fragment`,
    });
    expect(readPageExtras().referrer).toBeUndefined();
  });
});
