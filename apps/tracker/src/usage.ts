import { getPlan } from "../../web/src/lib/plans";
import type { QueueMessage } from "./schema";

export type MonthlySiteUsage = { siteId: string; month: string; events: number };

/** Count supported analytics events by site and their UTC month. */
export function countMonthlyUsage(messages: readonly QueueMessage[]): MonthlySiteUsage[] {
  const counts = new Map<string, MonthlySiteUsage>();

  for (const message of messages) {
    // Revenue events are deliberately not part of the monthly analytics allowance.
    if ((message.type as string) === "revenue") continue;
    const month = utcMonthKey(new Date(message.ts));
    const key = `${message.site}\u0000${month}`;
    const current = counts.get(key);
    if (current) {
      current.events += 1;
    } else {
      counts.set(key, { siteId: message.site, month, events: 1 });
    }
  }

  return [...counts.values()];
}

export function utcMonthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Stale flags are ignored immediately at UTC month rollover, including cached lookups. */
export function isOverLimitForMonth(
  overLimitAt: Date | string | null | undefined,
  now = new Date(),
): boolean {
  if (overLimitAt == null) return false;
  const date = overLimitAt instanceof Date ? overLimitAt : new Date(overLimitAt);
  return Number.isFinite(date.getTime()) && utcMonthKey(date) === utcMonthKey(now);
}

export function getEventLimitForPlan(plan: string | null | undefined): number {
  return getPlan(plan).eventsPerMonth;
}

export function exceedsMonthlyLimit(events: number, limit: number): boolean {
  return events > limit * 1.1;
}
