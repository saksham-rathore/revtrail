# Revtrail

Revtrail is a privacy-friendly analytics monorepo with a dashboard, browser tracker, server SDK, Dodo Payments attribution, first-party proxy support, and a scoped MCP server.

## Getting started

1. Install dependencies with `bun install`.
2. Copy `.env.example` to `.env` and replace the values needed for your local setup.
3. Start the web app and tracker with `bun run dev` (or run either workspace's `dev` script).

Run `bun run test`, `bun run typecheck`, and `bun run lint` for local checks. Generate database migrations with `bun run --filter @revtrail/db db:generate`; the web app owns schema changes.

## Environment variables

`.env.example` lists the variables and local defaults. Production requires the values marked **Yes** below. GitHub and Google sign-in are optional. Each provider needs its own client ID and secret.

`AUTH_EMAIL_ENABLED=false` temporarily allows signup and sign-in without verifying email addresses and turns off password reset emails. Set it to `true` or remove the override once Resend is ready. Accounts created with email turned off will need to verify their address before signing in after that change.

### Web app and auth

| Variable                   | Purpose                                                                                | Required in production |
| -------------------------- | -------------------------------------------------------------------------------------- | ---------------------- |
| `DATABASE_URL`             | Postgres connection for the web app, Drizzle, seed scripts, and local tracker tooling. | Yes                    |
| `BETTER_AUTH_SECRET`       | Session and token signing secret; at least 32 characters.                              | Yes                    |
| `BETTER_AUTH_URL`          | Public base URL used by Better Auth.                                                   | Yes                    |
| `GITHUB_CLIENT_ID`         | GitHub OAuth application ID.                                                           | No                     |
| `GITHUB_CLIENT_SECRET`     | GitHub OAuth application secret.                                                       | No                     |
| `GOOGLE_CLIENT_ID`         | Google OAuth application ID.                                                           | No                     |
| `GOOGLE_CLIENT_SECRET`     | Google OAuth application secret.                                                       | No                     |
| `UPSTASH_REDIS_REST_URL`   | Upstash REST endpoint for distributed auth and MCP rate limits.                        | Yes                    |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash REST token.                                                                    | Yes                    |
| `NEXT_PUBLIC_APP_URL`      | Public app URL used in Dodo webhook and billing links.                                 | Yes                    |
| `NEXT_PUBLIC_TRACKER_URL`  | Public tracker URL embedded in site install snippets.                                  | Yes                    |
| `RESEND_API_KEY`           | Resend credential for account verification and authentication email.                   | Yes for email delivery |
| `EMAIL_FROM`               | Verified sender address for authentication email.                                      | Yes                    |

### Dodo Payments

| Variable                      | Purpose                                                                           | Required in production |
| ----------------------------- | --------------------------------------------------------------------------------- | ---------------------- |
| `DODO_API_KEY`                | Dodo API credential used for checkout, plan changes, and billing portal sessions. | Yes                    |
| `DODO_ENVIRONMENT`            | Dodo API environment: `test_mode` locally or `live_mode` for live payments.       | Yes                    |
| `DODO_WEBHOOK_SECRET`         | Signing secret for account plan and subscription webhooks.                        | Yes                    |
| `DODO_PRODUCT_STARTER`        | Dodo product ID mapped to the Starter plan.                                       | Yes                    |
| `DODO_PRODUCT_GROWTH`         | Dodo product ID mapped to the Growth plan.                                        | Yes                    |
| `INTEGRATIONS_ENCRYPTION_KEY` | Base64-encoded 32-byte key for per-site Dodo revenue webhook secrets.             | Yes                    |

Per-site revenue webhooks use a separate signing secret entered in the site's Payments settings and encrypted with `INTEGRATIONS_ENCRYPTION_KEY`.

### Tracker, tests, and examples

| Variable or binding                                        | Purpose                                                                                                            | Required in production                             |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` | Local Wrangler value for the tracker's `HYPERDRIVE` binding; the dev helper derives it from `DATABASE_URL`.        | No; configure the Hyperdrive binding in Cloudflare |
| `E2E_DATABASE_URL`                                         | Local throwaway Postgres URL reset by Playwright. It must point to a local database ending in `_e2e`.              | No                                                 |
| `REVTRAIL_API_KEY`                                         | Name used in the server-events documentation snippet for a customer's write key. Revtrail itself does not read it. | No                                                 |
| `NODE_ENV`                                                 | Node/Bun runtime mode used for email and Redis behavior. The runtime sets this.                                    | Runtime-managed                                    |
| `NEXT_PHASE`                                               | Next.js build phase used for build-time environment defaults. Next.js sets this.                                   | Runtime-managed                                    |

The tracker also expects Wrangler bindings configured in `apps/tracker/wrangler.jsonc`: `HYPERDRIVE`, `EVENTS_QUEUE`, `RATE_LIMITER`, and `PROXY_RATE_LIMITER`. The web Worker uses `ASSETS` and `WORKER_SELF_REFERENCE` as configured by Wrangler/OpenNext.

## End-to-end tests

The Playwright suite uses a dedicated local Postgres database. Start it with:

```sh
docker run --name revtrail-e2e-pg \
  -e POSTGRES_USER=e2e \
  -e POSTGRES_PASSWORD=e2e \
  -e POSTGRES_DB=revtrail_e2e \
  -p 55432:5432 \
  -d postgres:17
```

Then run `bun run test:e2e`. The runner defaults `E2E_DATABASE_URL` to `postgres://e2e:e2e@127.0.0.1:55432/revtrail_e2e`, resets the `public` and `drizzle` schemas, applies the checked-in migrations, seeds the public demo site, and starts the local tracker and web app. A custom `E2E_DATABASE_URL` must point to a local database whose name ends in `_e2e`; that database is reset before each run. Never use the `.env` `DATABASE_URL` for tests.

## Packages and integrations

`packages/revtrail` builds the `revtrail`, `revtrail/react`, `revtrail/next`, `revtrail/server`, and `revtrail/dodo` entry points. The package is currently private and built locally; it is not published to npm. See its [README](packages/revtrail/README.md) for browser, server-side events and revenue, Dodo attribution, and proxy examples.

The web app exposes Dodo revenue webhooks at `/api/webhooks/dodo/{siteId}`, server revenue at `POST /api/v1/revenue`, custom server events at `POST /api/v1/events`, and the Streamable HTTP MCP endpoint at `/api/mcp`. Product documentation is available under `/docs`.
