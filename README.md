# Revtrail

Small monorepo for the Revtrail analytics dashboard, event tracker, shared database schema, and browser script.

## Getting started

1. Install dependencies with `bun install`.
2. Copy `.env.example` to `.env.local` and replace the placeholders with local values.
3. Start the web app and tracker with `bun run dev` (or run either workspace's `dev` script).

Run `bun run test`, `bun run typecheck`, and `bun run lint` for local checks. Generate database SQL with `bun run --filter @revtrail/db db:generate`; applying migrations requires a configured database.
