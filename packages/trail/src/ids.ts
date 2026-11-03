const SESSION_MS = 30 * 60 * 1000;

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {}
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

export function createIds(storage: Storage | null, now: () => number = Date.now) {
  let memoryVisitor: string | undefined;
  let memorySession: { id: string; last: number } | undefined;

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

  function sessionId(): string {
    const timestamp = now();
    try {
      const saved = JSON.parse(storage?.getItem("trail_sid") || "null") as { id?: unknown; last?: unknown } | null;
      if (saved && typeof saved.id === "string" && typeof saved.last === "number" && timestamp - saved.last <= SESSION_MS)
        memorySession = { id: saved.id, last: timestamp };
      else if (!storage && memorySession && timestamp - memorySession.last <= SESSION_MS) memorySession.last = timestamp;
      else memorySession = { id: randomId(), last: timestamp };
      storage?.setItem("trail_sid", JSON.stringify(memorySession));
    } catch {
      if (!memorySession || timestamp - memorySession.last > SESSION_MS) {
        memorySession = { id: randomId(), last: timestamp };
      } else {
        memorySession.last = timestamp;
      }
    }
    return memorySession.id;
  }

  return { visitorId, sessionId };
}
