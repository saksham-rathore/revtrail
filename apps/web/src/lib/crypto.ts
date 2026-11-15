const ENCRYPTION_KEY_ENV = "INTEGRATIONS_ENCRYPTION_KEY";
const AES_GCM_IV_BYTES = 12;

export async function encryptSecret(plaintext: string): Promise<string> {
  const key = await importEncryptionKey("encrypt");
  const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_BYTES));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plaintext),
  );

  return `v1:${encodeBase64(iv)}:${encodeBase64(new Uint8Array(ciphertext))}`;
}

export async function decryptSecret(encrypted: string): Promise<string> {
  const [version, encodedIv, encodedCiphertext, extra] = encrypted.split(":");
  if (version !== "v1" || !encodedIv || !encodedCiphertext || extra !== undefined) {
    throw new Error("Encrypted secret must use the v1 format.");
  }

  const iv = decodeBase64(encodedIv);
  if (iv.length !== AES_GCM_IV_BYTES) throw new Error("Encrypted secret has an invalid IV.");

  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    await importEncryptionKey("decrypt"),
    decodeBase64(encodedCiphertext),
  );
  return new TextDecoder().decode(plaintext);
}

async function importEncryptionKey(usage: KeyUsage): Promise<CryptoKey> {
  const encodedKey = process.env[ENCRYPTION_KEY_ENV];
  if (!encodedKey) throw new Error(`${ENCRYPTION_KEY_ENV} is not configured.`);

  const rawKey = decodeBase64(encodedKey);
  if (rawKey.length !== 32) {
    throw new Error(`${ENCRYPTION_KEY_ENV} must be base64-encoded 32-byte key material.`);
  }

  return crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, [usage]);
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function decodeBase64(value: string): Uint8Array<ArrayBuffer> {
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    if (encodeBase64(bytes) !== value) throw new Error("Invalid base64 value.");
    return bytes;
  } catch {
    throw new Error("Expected a valid base64 value.");
  }
}
