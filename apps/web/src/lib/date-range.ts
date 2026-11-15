export type DateRangeKey = "today" | "yesterday" | "7d" | "30d" | "90d";
export type DateBucket = "hour" | "day";

export type DateRange = {
  from: Date;
  to: Date;
  prevFrom: Date;
  prevTo: Date;
  label: string;
  bucket: DateBucket;
};

const RANGE_OPTIONS: Record<DateRangeKey, { label: string; days: number }> = {
  today: { label: "Today", days: 1 },
  yesterday: { label: "Yesterday", days: 1 },
  "7d": { label: "Last 7 days", days: 7 },
  "30d": { label: "Last 30 days", days: 30 },
  "90d": { label: "Last 90 days", days: 90 },
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

export function parseDateRange(value: string | null | undefined): DateRangeKey {
  return value && Object.hasOwn(RANGE_OPTIONS, value) ? (value as DateRangeKey) : "7d";
}

/** Build half-open time windows from local calendar boundaries in the site's timezone. */
export function getDateRange(
  value: string | null | undefined,
  timezone: string,
  now = new Date(),
): DateRange {
  const key = parseDateRange(value);
  const option = RANGE_OPTIONS[key];
  const today = getZonedParts(now, timezone);

  if (key === "today") {
    const from = zonedDateTimeToUtc({ ...today, hour: 0, minute: 0, second: 0 }, timezone);
    const previousDay = addCalendarDays(today, -1);
    const prevFrom = zonedDateTimeToUtc(
      { ...previousDay, hour: 0, minute: 0, second: 0 },
      timezone,
    );
    const prevTo = zonedDateTimeToUtc(
      { ...previousDay, hour: today.hour, minute: today.minute, second: today.second },
      timezone,
    );
    return { from, to: now, prevFrom, prevTo, label: option.label, bucket: "hour" };
  }

  if (key === "yesterday") {
    const yesterday = addCalendarDays(today, -1);
    const dayBefore = addCalendarDays(today, -2);
    return {
      from: zonedDateTimeToUtc({ ...yesterday, hour: 0, minute: 0, second: 0 }, timezone),
      to: zonedDateTimeToUtc({ ...today, hour: 0, minute: 0, second: 0 }, timezone),
      prevFrom: zonedDateTimeToUtc({ ...dayBefore, hour: 0, minute: 0, second: 0 }, timezone),
      prevTo: zonedDateTimeToUtc({ ...yesterday, hour: 0, minute: 0, second: 0 }, timezone),
      label: option.label,
      bucket: "hour",
    };
  }

  const fromDay = addCalendarDays(today, -(option.days - 1));
  const previousFromDay = addCalendarDays(fromDay, -option.days);
  const tomorrow = addCalendarDays(today, 1);
  const from = zonedDateTimeToUtc({ ...fromDay, hour: 0, minute: 0, second: 0 }, timezone);
  const previousFrom = zonedDateTimeToUtc(
    { ...previousFromDay, hour: 0, minute: 0, second: 0 },
    timezone,
  );
  const to = zonedDateTimeToUtc({ ...tomorrow, hour: 0, minute: 0, second: 0 }, timezone);

  return {
    from,
    to,
    prevFrom: new Date(previousFrom.getTime()),
    prevTo: from,
    label: option.label,
    bucket: "day",
  };
}

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function getZonedParts(date: Date, timezone: string): ZonedParts {
  const formatter =
    formatterCache.get(timezone) ??
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  formatterCache.set(timezone, formatter);
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

function addCalendarDays(parts: ZonedParts, amount: number): ZonedParts {
  const calendar = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + amount));
  return {
    ...parts,
    year: calendar.getUTCFullYear(),
    month: calendar.getUTCMonth() + 1,
    day: calendar.getUTCDate(),
  };
}

function zonedDateTimeToUtc(parts: ZonedParts, timezone: string): Date {
  const target = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  let candidate = target;

  // Iterate the zone offset at the candidate instant; this also handles 23/25 hour DST days.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const actual = getZonedParts(new Date(candidate), timezone);
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
      actual.second,
    );
    const correction = target - actualAsUtc;
    if (correction === 0) break;
    candidate += correction;
  }

  return new Date(candidate);
}
