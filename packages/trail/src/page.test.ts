// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { readPageContext, readPageExtras } from "./page";

describe("page extraction", () => {
  beforeEach(() => {
    history.replaceState(
      {},
      "",
      "/plans?token=private&utm_source=newsletter&utm_campaign=launch#secret",
    );
    document.title = "Plans";
  });

  it("limits page fields and retains only approved query attribution", () => {
    const context = readPageContext();
    const extras = readPageExtras(() => {});
    expect(context.path).toBe("/plans");
    expect(extras.title).toBe("Plans");
    expect(extras.utm).toEqual({ source: "newsletter", campaign: "launch" });
    expect(JSON.stringify({ ...context, ...extras })).not.toContain("private");
    expect(JSON.stringify({ ...context, ...extras })).not.toContain("secret");
  });

  it("reports the click id name without including its value", () => {
    history.replaceState({}, "", "/plans?gclid=do-not-send");
    let campaign = "";
    const extras = readPageExtras((key) => {
      campaign = key;
    });
    expect(extras.clickId).toBe("gclid");
    expect(campaign).toBeTruthy();
    expect(JSON.stringify(extras)).not.toContain("do-not-send");
  });

  it("uses an empty campaign key when no attribution is present", () => {
    history.replaceState({}, "", "/plans");
    let called = false;
    readPageExtras(() => {
      called = true;
    });
    expect(called).toBe(false);
  });

  it("changes the campaign key when UTM values change", () => {
    history.replaceState({}, "", "/plans?utm_source=newsletter&utm_campaign=launch");
    let first = "";
    readPageExtras((key) => {
      first = key;
    });
    history.replaceState({}, "", "/plans?utm_source=search&utm_campaign=launch");
    let next = "";
    readPageExtras((key) => {
      next = key;
    });
    expect(next).not.toBe(first);
  });

  it("omits a same-host referrer", () => {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      value: `${location.origin}/previous?private=1#fragment`,
    });
    expect(readPageExtras(() => {}).referrer).toBeUndefined();
  });
});
