# Architecture

```text
trail.js (browser) → tracker Worker (e.<domain>) → Cloudflare Queue → batch insert → Neon Postgres
Polar webhooks ─────────────→ web (Next.js /api) ─────────────────────────────→ Neon
Dashboard + MCP (Next.js on Cloudflare Workers) ← reads Neon via Hyperdrive
```

- `apps/web` owns the dashboard, auth, API routes, and all database migrations.
- `apps/tracker` serves the browser script and accepts event collection requests. It only inserts into `events` once ingestion is implemented.
- `packages/db` owns the Drizzle schema and connection factory shared by web and tracker.
- `packages/trail` will build the browser script served at the tracker's `/trail.js` route.

Every dashboard query must filter by a `site_id` owned by the signed-in user. The tracker will only insert event rows; the web app owns all schema changes.
