import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("integration secret encryption", () => {
  it("encrypts and decrypts with AES-256-GCM", async () => {
    vi.stubEnv("INTEGRATIONS_ENCRYPTION_KEY", randomBase64Key());

    const encrypted = await encryptSecret("whsec_sensitive-value");

    expect(encrypted).toMatch(/^v1:[A-Za-z0-9+/]+=*:[A-Za-z0-9+/]+=*$/);
    expect(encrypted).not.toContain("whsec_sensitive-value");
    await expect(decryptSecret(encrypted)).resolves.toBe("whsec_sensitive-value");
  });

  it("rejects tampered ciphertext", async () => {
    vi.stubEnv("INTEGRATIONS_ENCRYPTION_KEY", randomBase64Key());

    const encrypted = await encryptSecret("whsec_sensitive-value");
    const [version, iv, ciphertext] = encrypted.split(":");
    const alteredCiphertext = `${ciphertext?.startsWith("A") ? "B" : "A"}${ciphertext?.slice(1)}`;

    await expect(decryptSecret(`${version}:${iv}:${alteredCiphertext}`)).rejects.toThrow();
  });
});

function randomBase64Key() {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64");
}
