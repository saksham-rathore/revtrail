const configuredTrackerUrl = process.env.NEXT_PUBLIC_TRACKER_URL?.trim();

export const TRACKER_URL = (configuredTrackerUrl || "http://localhost:8787").replace(/\/+$/, "");
