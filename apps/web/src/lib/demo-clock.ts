import { sql } from "@revtrail/db";
import type { DateRange } from "@/lib/date-range";
import { DEMO_SITE_ID } from "@/lib/site-access";

type Database = Awaited<ReturnType<typeof import("@/lib/db").getDb>>;

let cachedSeed: { expiresAt: number; value: Date } | undefined;

export async function getDemoSeedTime(db: Database): Promise<Date> {
  if (cachedSeed && cachedSeed.expiresAt > Date.now()) return new Date(cachedSeed.value);
  const [row] = await db.execute<{ seedTime: Date | string | null }>(sql`
    select max(ts) as "seedTime" from events where site_id = ${DEMO_SITE_ID}
  `);
  const value = row?.seedTime ? new Date(row.seedTime) : new Date();
  cachedSeed = { value, expiresAt: Date.now() + 10 * 60_000 };
  return new Date(value);
}

export function getDemoOffsetMs(seedTime: Date, now = new Date()): number {
  return Math.floor(Math.max(0, now.getTime() - seedTime.getTime()) / 60_000) * 60_000;
}

export function shiftRangeBack<T extends DateRange>(range: T, offsetMs: number): T {
  return {
    ...range,
    from: shiftDateForward(range.from, -offsetMs),
    to: shiftDateForward(range.to, -offsetMs),
    prevFrom: shiftDateForward(range.prevFrom, -offsetMs),
    prevTo: shiftDateForward(range.prevTo, -offsetMs),
  };
}

export function shiftDateForward(date: Date, offsetMs: number): Date {
  return new Date(date.getTime() + offsetMs);
}

export function shiftIsoForward(iso: string, offsetMs: number): string {
  return shiftDateForward(new Date(iso), offsetMs).toISOString();
}

/**
 * Shift newest-first demo feed timestamps without losing genuine gaps. The seed
 * can contain many events clamped to the same instant; give those exact ties a
 * stable cadence so the live feeds don't show every row at the same time.
 */
export function shiftOrderedTimestampsForward(
  timestamps: readonly (Date | string)[],
  offsetMs: number,
  tieStepMs = 15_000,
): string[] {
  const originalTimes = timestamps.map((timestamp) =>
    timestamp instanceof Date ? timestamp.getTime() : Date.parse(timestamp),
  );
  const shiftedTimes = originalTimes.map((timestamp) => timestamp + offsetMs);

  for (let start = 0; start < originalTimes.length; ) {
    let end = start + 1;
    while (end < originalTimes.length && originalTimes[end] === originalTimes[start]) end += 1;

    const tieCount = end - start;
    if (tieCount > 1) {
      const nextTime = originalTimes[end];
      const currentTime = originalTimes[start] ?? 0;
      const nextGap = nextTime === undefined ? null : currentTime - nextTime;
      const maxStep = nextGap === null ? tieStepMs : Math.floor((nextGap - 1) / (tieCount - 1));
      const step = Math.max(1, Math.min(tieStepMs, maxStep));
      const currentShiftedTime = shiftedTimes[start] ?? 0;
      for (let index = start + 1; index < end; index += 1) {
        shiftedTimes[index] = currentShiftedTime - (index - start) * step;
      }
    }

    start = end;
  }

  return shiftedTimes.map((timestamp) => new Date(timestamp).toISOString());
}
