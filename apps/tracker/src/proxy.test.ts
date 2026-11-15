import { describe, expect, it } from "vitest";
import { isIpLiteral, readProxyRequest } from "./proxy";

describe("proxied request metadata", () => {
  it("accepts IPv4 and IPv6 literals and rejects hostnames and malformed IPs", () => {
    expect(isIpLiteral("203.0.113.7")).toBe(true);
    expect(isIpLiteral("2001:db8::1")).toBe(true);
    expect(isIpLiteral("tracker.example.com")).toBe(false);
    expect(isIpLiteral("256.0.0.1")).toBe(false);
    expect(isIpLiteral("203.0.113.07")).toBe(false);
  });

  it("recognizes the proxy marker and falls back to the connecting IP", () => {
    const info = readProxyRequest(
      new Headers({
        "x-revtrail-client-ip": "spoofed.invalid",
        "cf-connecting-ip": "198.51.100.9",
        "x-revtrail-city": "New%20York",
      }),
    );

    expect(info).toEqual({
      clientIp: "198.51.100.9",
      connectingIp: "198.51.100.9",
      geo: { city: "New%20York" },
    });
  });

  it("does not treat direct requests as proxied", () => {
    expect(readProxyRequest(new Headers({ "cf-connecting-ip": "198.51.100.9" }))).toBeUndefined();
  });
});
