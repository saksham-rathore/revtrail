const SESSION_MS = 30 * 60 * 1000;

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {}
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

export function createIds(storage: Storage | null, now: () => number = Date.now) {
  let memoryVisitor: string | undefined;
  let memorySession: { id: string; last: number; c: string } | undefined;

  function visitorId(): string {
    if (memoryVisitor) return memoryVisitor;
    try {
      memoryVisitor = storage?.getItem("trail_vid") || randomId();
      storage?.setItem("trail_vid", memoryVisitor);
    } catch {
      memoryVisitor ||= randomId();
    }
    return memoryVisitor!;
  }

  function getSession(campaign?: string): string {
    const timestamp = now();
    let saved: { id?: unknown; last?: unknown; c?: string } | null = null;
    try {
      saved = JSON.parse(storage?.getItem("trail_sid") || "null") as {
        id?: unknown;
        last?: unknown;
        c?: string;
      } | null;
    } catch {
      storage = null;
    }
    if (
      saved &&
      typeof saved.id === "string" &&
      typeof saved.last === "number" &&
      timestamp - saved.last <= SESSION_MS
    ) {
      saved.last = timestamp;
      saved.c ||= "";
      memorySession = saved as typeof memorySession;
    } else if (!storage && memorySession && timestamp - memorySession.last <= SESSION_MS)
      memorySession.last = timestamp;
    else memorySession = { id: randomId(), last: timestamp, c: campaign || "" };
    if (campaign && campaign !== memorySession!.c) {
      memorySession!.id = randomId();
      memorySession!.c = campaign;
    }
    try {
      storage?.setItem("trail_sid", JSON.stringify(memorySession));
    } catch {
      storage = null;
    }
    return memorySession!.id;
  }

  return { visitorId, sessionId: getSession };
}
