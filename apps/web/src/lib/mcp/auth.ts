import type { createDb } from "@revtrail/db";
import { type VerifiedApiKey, verifyApiKey } from "@/lib/api-keys";

type Database = ReturnType<typeof createDb>;

const MISSING_KEY_MESSAGE =
  "Missing API key. Add Authorization: Bearer rt_live_… and create a key in Account → API keys.";
const INVALID_KEY_MESSAGE =
  "Invalid or revoked API key. Create a new key in Account → API keys and update your MCP client.";

export async function authenticateMcpRequest(
  request: Request,
  db: Database,
): Promise<{ key: VerifiedApiKey } | Response> {
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 401 });
  }

  const key = await verifyApiKey(db, authorization);
  if (!key) return Response.json({ error: INVALID_KEY_MESSAGE }, { status: 401 });
  return { key };
}
