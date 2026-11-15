import { describe, expect, it } from "vitest";
import { canUnlinkAccount, getSessionAgentLabel } from "./account-helpers";

describe("account settings helpers", () => {
  it("labels a browser and operating system from the user agent", () => {
    expect(
      getSessionAgentLabel(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      ),
    ).toBe("Safari on macOS");
    expect(
      getSessionAgentLabel(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0",
      ),
    ).toBe("Edge on Windows");
    expect(getSessionAgentLabel(null)).toBe("Unknown browser on unknown device");
  });

  it("only allows unlinking an account when another sign-in account remains", () => {
    const onlyLogin = [{ id: "github-1", providerId: "github" }];
    expect(canUnlinkAccount("github-1", onlyLogin)).toBe(false);
    expect(
      canUnlinkAccount("missing", [...onlyLogin, { id: "credential-1", providerId: "credential" }]),
    ).toBe(false);
    expect(
      canUnlinkAccount("github-1", [
        ...onlyLogin,
        { id: "credential-1", providerId: "credential" },
      ]),
    ).toBe(true);
    expect(
      canUnlinkAccount("github-1", [...onlyLogin, { id: "google-1", providerId: "google" }]),
    ).toBe(true);
  });
});
