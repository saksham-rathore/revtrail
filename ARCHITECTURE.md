# Architecture

```text
trail.js / revtrail browser SDK → tracker Worker (e.<domain>) → Cloudflare Queue → writer → Neon Postgres
first-party proxy (site domain) ────────────────────────────────┘
Dodo webhooks → web (Next.js /api) → revenue events ───────────────────────────→ Neon Postgres
server events/revenue APIs + dashboard + MCP (Next.js) ←─────── Hyperdrive ────┘
```

- `apps/web` owns the dashboard, auth, billing, Dodo webhook handling, API routes, MCP server, and all database migrations.
- `apps/tracker` serves the browser script, accepts collection requests, and writes queued browser events, sessions, visitors, and usage counts. It does not own schema changes.
- `packages/db` owns the Drizzle schema and connection factory shared by web and tracker.
- `packages/trail` builds the browser script served at the tracker's `/trail.js` route.
- `packages/revtrail` provides browser, React, Next.js, server, Dodo, and first-party proxy entry points. It is built from this repository and is not currently published to npm.
- `POST /api/v1/events` records authenticated server-side custom events; `POST /api/v1/revenue` records authenticated server-side payments and refunds.
- `/api/mcp` exposes scoped analytics and setup tools over Streamable HTTP.

Dashboard queries and API/MCP requests must filter by a site owned by the signed-in user or allowed by the API key's site scope. The web app owns all schema changes.
