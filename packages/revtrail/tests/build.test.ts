import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const dist = new URL("../dist/", import.meta.url);

describe("package build outputs", () => {
  it("builds every entry and preserves client component directives", async () => {
    const [browser, react, next, proxy, server, rootTypes, reactTypes, nextTypes, serverTypes] =
      await Promise.all(
        [
          "index.js",
          "react.js",
          "next.js",
          "proxy.js",
          "server.js",
          "types/revtrail/src/index.d.ts",
          "types/revtrail/src/react.d.ts",
          "types/revtrail/src/next.d.ts",
          "types/revtrail/src/server.d.ts",
        ].map((file) => readFile(new URL(file, dist), "utf8")),
      );

    expect(browser).toContain("pageview");
    expect(react).toMatch(/^['"]use client['"];?/);
    expect(next).toContain('from "./react.js"');
    expect(next).toContain('from "./proxy.js"');
    expect(proxy).toContain("createRevtrailProxy");
    expect(server).toContain("/api/v1/revenue");
    expect(rootTypes).toContain("declare function init");
    expect(reactTypes).toContain("Revtrail");
    expect(nextTypes).toContain("Revtrail");
    expect(serverTypes).toContain("TrailPayload");
    expect(gzipSync(browser).byteLength).toBeLessThan(3 * 1024);
  });
});
