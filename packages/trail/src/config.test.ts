// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { readConfig, shouldSkip } from "./config";

function scriptWithApi(api?: string) {
  const script = document.createElement("script");
  script.src = "https://cdn.revtrail.app/trail.js";
  script.setAttribute("data-site", "site_test");
  if (api !== undefined) script.setAttribute("data-api", api);
  return script;
}

describe("collection endpoint configuration", () => {
  it("keeps the path from an absolute data-api URL", () => {
    expect(readConfig(scriptWithApi("https://analytics.example.com/_rt"))?.endpoint).toBe(
      "https://analytics.example.com/_rt/collect",
    );
  });

  it("resolves a path data-api against the page URL", () => {
    const pageOrigin = window.location.origin;
    expect(readConfig(scriptWithApi("/_rt"))?.endpoint).toBe(`${pageOrigin}/_rt/collect`);
  });

  it("trims trailing slashes from the data-api path", () => {
    expect(readConfig(scriptWithApi("https://analytics.example.com/_rt///"))?.endpoint).toBe(
      "https://analytics.example.com/_rt/collect",
    );
  });

  it("uses the script origin when data-api is absent", () => {
    expect(readConfig(scriptWithApi())?.endpoint).toBe("https://cdn.revtrail.app/collect");
  });
});

describe("collection opt-outs", () => {
  it("skips localhost unless the script explicitly allows it", () => {
    expect(shouldSkip(false, "localhost", "http:", false)).toBe(true);
    expect(shouldSkip(false, "shop.localhost", "https:", false)).toBe(true);
    expect(shouldSkip(true, "localhost", "http:", false)).toBe(false);
  });

  it("skips webdriver unless the script explicitly allows it", () => {
    expect(shouldSkip(false, "example.com", "https:", true)).toBe(true);
    expect(shouldSkip(true, "example.com", "https:", true)).toBe(false);
  });
});
