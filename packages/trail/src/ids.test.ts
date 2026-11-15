// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { createIds } from "./ids";

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, String(value));
    },
    removeItem: (key) => {
      values.delete(key);
    },
    clear: () => values.clear(),
    key: (index) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
}

describe("browser identifiers", () => {
  it("keeps the session for the same campaign after reload", () => {
    const storage = memoryStorage();
    const first = createIds(storage, () => 1000).sessionId("campaign-a");
    expect(createIds(storage, () => 2000).sessionId("campaign-a")).toBe(first);
    expect(JSON.parse(storage.getItem("trail_sid")!).c).toBe("campaign-a");
  });

  it("rotates when a pageview has a different campaign", () => {
    const ids = createIds(memoryStorage(), () => 1000);
    const first = ids.sessionId("campaign-a");
    expect(ids.sessionId("campaign-b")).not.toBe(first);
  });

  it("keeps the session on pageviews without campaign parameters", () => {
    const ids = createIds(memoryStorage(), () => 1000);
    const first = ids.sessionId("campaign-a");
    expect(ids.sessionId("")).toBe(first);
    expect(ids.sessionId()).toBe(first);
  });

  it("rotates a session after more than 30 minutes without activity", () => {
    let time = 1000;
    const ids = createIds(memoryStorage(), () => time);
    const first = ids.sessionId();
    time += 30 * 60 * 1000 + 1;
    expect(ids.sessionId()).not.toBe(first);
  });

  it("keeps page identifiers in memory when storage throws", () => {
    const blocked = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    const ids = createIds(blocked, () => 5000);
    expect(() => ids.visitorId()).not.toThrow();
    expect(ids.visitorId()).toBe(ids.visitorId());
    expect(ids.sessionId("campaign-a")).toBe(ids.sessionId("campaign-a"));
  });
});
