import { describe, expect, it } from "vitest";
import { app } from "./app";

describe("tracker routes", () => {
  it("returns ok from health", async () => {
    const response = await app.request("/health");

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("ok");
  });

  it("accepts collection requests", async () => {
    const response = await app.request("/collect", { method: "POST" });

    expect(response.status).toBe(202);
  });

  it("serves the browser script as JavaScript", async () => {
    const response = await app.request("/trail.js");

    expect(response.headers.get("content-type")).toContain("application/javascript");
    expect(response.headers.get("cache-control")).toContain("max-age=300");
  });
});
