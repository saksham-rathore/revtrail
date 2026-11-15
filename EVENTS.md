# Event collection and storage

## Browser payload

The browser posts a JSON string to `POST /collect` as `text/plain` (using `sendBeacon`, or a keepalive `fetch` fallback). The collector rejects bodies over 8 KB, strips unknown keys, validates limits, and returns `202` for accepted events. A missing or recognized bot user agent is dropped with `202`. `OPTIONS /collect` allows `POST` and the `Content-Type` header; collection responses allow any origin without credentials.

```ts
type TrailPayload = {
  site: string; // site_… from data-site
  type: "pageview" | "custom" | "engagement" | "identify";
  hostname: string; // lowercase location.hostname
  path: string; // pathname only, no query/hash; max 512
  title?: string; // pageview only; max 200
  referrer?: string; // different host only; origin + pathname, no query; max 512
  visitorId: string; // persisted random id
  sessionId: string; // random id, renewed after 30 minutes inactive
  screenWidth: number; // screen.width
  lang?: string; // navigator.language
  utm?: { source?: string; medium?: string; campaign?: string; term?: string; content?: string }; // URL params, max 200 each
  clickId?: "gclid" | "fbclid" | "msclkid" | "ttclid" | "li_fat_id"; // identifier type only, never its value
  name?: string; // custom only; required, max 64, /^[\w .:-]+$/
  props?: Record<string, string | number | boolean>; // custom only; max 20 keys, key 64, string value 200
  durationMs?: number; // engagement only; 0..86_400_000
  userId?: string; // identify only; max 128
};
```

The browser never sends the full query string, hash, IP, form contents, or cookies. UTMs and click ID type are read on each pageview; the collector retains the first event's attribution for the session. On the server, the site and hostname are checked, requests are rate limited by site and client IP, and country/region/city plus browser/OS/device are added. A site marked `over_limit_at` during the current UTC month receives `202` and is dropped before queueing; a flag from an earlier UTC month is ignored. The collector uses IP only as a rate-limit key and never queues or persists it in analytics records; the raw user agent is also discarded after parsing. A click ID supplies source/medium only when no UTM values were provided.

## `events`

One row per action. `id` is an identity primary key; unique `event_id` makes queue retries idempotent. Each event belongs to a site, session, and visitor and stores server time, type (`pageview`, `custom`, `engagement`, `identify`, or `revenue`), name, hostname, path, title, optional duration and JSON properties, plus optional revenue amount in minor units, currency, and payment ID. Indexes support site/time, site/type/time, and site/session reads; site/payment ID and event ID are unique. There is no IP column. Dodo `payment.succeeded` and `refund.succeeded` webhooks are verified against the site's encrypted signing secret at `/api/webhooks/dodo/{siteId}`. A payment's `metadata.revtrail_vid` links it to the visitor and their latest known session. Trusted servers can also write revenue through `POST /api/v1/revenue` and custom events through `POST /api/v1/events`, using a write-scoped API key. Payment IDs and event IDs make retries idempotent.

## `sessions`

One row per site/session, keyed by (`site_id`, `session_id`). It tracks visitor, start/last-seen times, entry/exit paths, pageview count, first-event referrer and UTM/click attribution, country/region/city, device/browser/OS, screen width, and language. Session conflicts advance `last_seen`, the latest pageview exit path, and pageview count while preserving first-touch fields. Indexes support site/start-time and site/visitor reads.

## `visitors`

One row per person per site, keyed by (`site_id`, `visitor_id`). It stores first/last-seen times, an optional identified user ID, and first-session referrer host plus UTM source/medium/campaign. Later events advance `last_seen`; identify events can set the user ID. An index supports site/user lookup.
