import { describe, expect, it } from "vitest";
import { DomainValidationError, normalizeDomain } from "@/lib/domain";

describe("normalizeDomain", () => {
  it.each([
    ["HTTPS://WWW.Example.com:443/pricing?ref=launch", "example.com"],
    ["www.example.co.uk.", "example.co.uk"],
    ["localhost:3000/app", "localhost"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeDomain(input)).toBe(expected);
  });

  it.each([
    "",
    "example",
    "-bad.example.com",
    "bad-.example.com",
    "a..example.com",
    "user@host.com",
  ])("rejects %s", (input) => {
    expect(() => normalizeDomain(input)).toThrow(DomainValidationError);
  });
});
