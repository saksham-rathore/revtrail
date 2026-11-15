const DEFAULT_BASE_URL = "https://revtrail.app";
const REQUEST_TIMEOUT_MS = 10_000;

export type RevenuePayload = {
  siteId: string;
  visitorId?: string;
  /** Revenue amount in the currency's minor unit (for example, cents). */
  amount: number;
  currency: string;
  paymentId: string;
  kind?: string;
  occurredAt?: string | Date;
};

/** @deprecated Use RevenuePayload for revenue events. */
export type TrailPayload = RevenuePayload;

type CustomEventBase = {
  siteId: string;
  name: string;
  props?: Record<string, string | number | boolean>;
  occurredAt?: string | Date;
  eventId?: string;
};

export type TrackPayload = CustomEventBase &
  ({ visitorId: string; userId?: string } | { userId: string; visitorId?: string });

export type RevtrailOptions = {
  apiKey: string;
  baseUrl?: string;
};

export class RevtrailError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "RevtrailError";
  }
}

export class RevtrailHttpError extends RevtrailError {
  readonly status: number;
  readonly statusText: string;

  constructor(status: number, statusText: string) {
    super(`Revtrail returned HTTP ${status}${statusText ? ` ${statusText}` : ""}.`);
    this.name = "RevtrailHttpError";
    this.status = status;
    this.statusText = statusText;
  }
}

export class RevtrailTimeoutError extends RevtrailError {
  constructor() {
    super(`Revtrail request timed out after ${REQUEST_TIMEOUT_MS} ms.`);
    this.name = "RevtrailTimeoutError";
  }
}

export class RevtrailNetworkError extends RevtrailError {
  constructor(options?: ErrorOptions) {
    super("Revtrail request failed before receiving a response.", options);
    this.name = "RevtrailNetworkError";
  }
}

export function createRevtrail({ apiKey, baseUrl = DEFAULT_BASE_URL }: RevtrailOptions) {
  const base = baseUrl.replace(/\/+$/, "");

  return {
    async revenue(payload: RevenuePayload): Promise<void> {
      await post(`${base}/api/v1/revenue`, apiKey, payload);
    },

    async track(payload: TrackPayload): Promise<void> {
      await post(`${base}/api/v1/events`, apiKey, withEventId(payload));
    },

    async trackBatch(payloads: readonly TrackPayload[]): Promise<void> {
      await post(`${base}/api/v1/events`, apiKey, { events: payloads.map(withEventId) });
    },
  };
}

function withEventId<T extends TrackPayload>(payload: T): T & { eventId: string } {
  return { ...payload, eventId: payload.eventId ?? crypto.randomUUID() };
}

async function post(url: string, apiKey: string, payload: unknown): Promise<void> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch (error) {
      if (timedOut) throw new RevtrailTimeoutError();
      throw new RevtrailNetworkError({ cause: error });
    } finally {
      clearTimeout(timeout);
    }

    if (response.ok) return;
    const error = new RevtrailHttpError(response.status, response.statusText);
    if (response.status >= 500 && attempt === 0) continue;
    throw error;
  }
}
