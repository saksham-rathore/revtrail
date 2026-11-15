import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { authenticateMcpRequest } from "@/lib/mcp/auth";
import { isWithinMcpRateLimit } from "@/lib/mcp/rate-limit";
import { createRevtrailMcpHandler } from "@/lib/mcp/server";

async function handleMcpRequest(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    return Response.json(
      {
        error:
          "Missing API key. Add Authorization: Bearer rt_live_… and create a key in Account → API keys.",
      },
      { status: 401 },
    );
  }

  try {
    const db = await getDb();
    const auth = await authenticateMcpRequest(request, db);
    if (auth instanceof Response) return auth;

    if (!(await isWithinMcpRateLimit(auth.key.keyId))) {
      return Response.json(
        { error: "Rate limit reached. MCP API keys allow 60 requests per minute; wait and retry." },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }

    const env = getEnv();
    const handler = createRevtrailMcpHandler({
      db,
      key: auth.key,
      appUrl: env.NEXT_PUBLIC_APP_URL,
      trackerUrl: env.NEXT_PUBLIC_TRACKER_URL,
    });
    return await handler(request);
  } catch (error) {
    console.error("Revtrail MCP request failed", error);
    return Response.json(
      {
        error:
          "Revtrail could not handle this MCP request. Check the server configuration and try again.",
      },
      { status: 500 },
    );
  }
}

export const GET = handleMcpRequest;
export const POST = handleMcpRequest;
