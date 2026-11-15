type MetadataValue = string | number | boolean;
type Metadata = Record<string, MetadataValue>;
type DodoCreateParams = { metadata?: Metadata | null };

let warnedMissingVisitorId = false;
let warnedExistingVisitorId = false;

/** Add Revtrail's visitor ID to any Dodo create params object without importing the SDK. */
export function withRevtrail<T extends DodoCreateParams>(params: T, visitorId?: string | null): T {
  const normalizedVisitorId = visitorId?.trim();
  if (!normalizedVisitorId) {
    if (!warnedMissingVisitorId) {
      warnedMissingVisitorId = true;
      console.warn(
        "Revtrail: no visitor id — this payment won't be attributed. Pass trail.visitorId() from the browser.",
      );
    }
    return params;
  }

  const existing = params.metadata ?? {};
  if (existing.revtrail_vid !== undefined && existing.revtrail_vid !== normalizedVisitorId) {
    if (!warnedExistingVisitorId) {
      warnedExistingVisitorId = true;
      console.warn("Revtrail: keeping the existing metadata.revtrail_vid value.");
    }
    return { ...params, metadata: { ...existing } };
  }

  return {
    ...params,
    metadata: { ...existing, revtrail_vid: normalizedVisitorId },
  };
}

/** Read the visitor ID from a JSON body, x-revtrail-vid header, or rt_vid cookie. */
export async function getVisitorIdFromRequest(request: Request): Promise<string | null> {
  try {
    const body: unknown = await request.clone().json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      const visitorId = readVisitorId((body as Record<string, unknown>).revtrail_vid);
      if (visitorId) return visitorId;
    }
  } catch {
    // JSON body is optional; continue with the header and cookie sources.
  }

  const headerVisitorId = readVisitorId(request.headers.get("x-revtrail-vid"));
  if (headerVisitorId) return headerVisitorId;

  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const cookie of cookieHeader.split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== "rt_vid") continue;
    const rawValue = cookie.slice(separator + 1).trim();
    let decodedValue = rawValue;
    try {
      decodedValue = decodeURIComponent(rawValue);
    } catch {
      // Keep a literal cookie value if it is not percent-encoded correctly.
    }
    return readVisitorId(decodedValue);
  }

  return null;
}

function readVisitorId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized || null;
}
