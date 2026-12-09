# Revtrail launch spec


- **Date:** 2026-12-09
- **Status:** Core functionality first. The pilot and paid-launch sections are follow-on reference.
- **Current target:** Verify install → tagged visit → Dodo purchase and refund → correct campaign and net revenue.
- **Quick read:** [One-page TL;DR](LAUNCH-TLDR.md)

## 1. Executive summary

Revtrail is a working web analytics MVP with revenue attribution. The most useful promise is simple: a site owner can tell which source, campaign, or landing page led to a purchase. The repo has enough product to test that promise with real users. The launch risk is data correctness and deployment, particularly when the collector queue and payment webhooks deliver in a different order.

Use the remaining day on reliable attribution. The main flow should show the right campaign, preserve gross and net totals, deduplicate retries, and explicitly label sales without a matching visit. Run the same path on staging when the Dodo test merchant and endpoint are available. A small pilot is a follow-on decision. Billing, SDK publication, marketing, and MCP work can wait.

| Item | Current call |
|---|---|
| Closest viable customer | A small SaaS team already using Dodo Payments, with a website it can modify and a checkout path it controls |
| Core job | Trace a real purchase back to the campaign that acquired the customer |
| Riskiest proven bug | An eligible visit arrives in Postgres after a payment and the sale stays unattributed |
| First delivery | One site, one script, one test purchase, one partial refund, one Revenue dashboard |
| Biggest external dependency | Access to the actual staging infrastructure and a Dodo test merchant |
| Rough effort | 1–2 focused weeks to an invite-only beta, 4–6 weeks total to a paid public launch. One developer familiar with the repo, with provider access. Re-estimate after staging. |

## 2. Product scope

### Core user and workflow

- **Buyer and operator:** A founder or growth lead who already has Dodo and wants to know which campaigns produce revenue. They or a teammate can deploy a script and attach visitor metadata when creating checkout.
- **Trigger:** They share a tagged campaign link and want to see whether that channel brought a paying customer.
- **First successful outcome:** Open Revenue, identify the test sale by ID, and explain why the expected source got credit. Repeat with a refund and see the net total change by the expected amount.
- **Technical path:** Revtrail script → tracker Worker → Cloudflare Queue → Postgres. Dodo webhooks or the server revenue API write monetary events. The Next.js dashboard reads site-scoped analytics.
- **Dodo has two roles:** A merchant connects Dodo to attribute its customers' payments. Revtrail separately uses Dodo to bill its own subscribers. Verify these flows independently.

### Scope by stage

| Area | Today / pilot | Before paid launch |
|---|---|---|
| Tracking | One script-tag install, pageview, tagged campaign, first-event status | Repeatable onboarding and clear diagnosis for a missing script or blocked event |
| Revenue | Native Dodo checkout metadata and verified test webhook, one currency per test, linked refund | Real provider contract verified, replay and reconciliation documented, ambiguous states observable |
| Account | Signup, email verification, site ownership, manual onboarding | Reliable recovery and support flow, ownership and API key behavior verified |
| Deploy | Staging web, tracker, and disposable test data, or a reproducible local handoff | Repeatable release, production alerts, backup/restore check, named on-call owner |
| Billing | Free pilot with participation by invitation | Real checkout, renewals, failed payments, cancellations, upgrades/downgrades, and caps verified |
| SDK/API | Script tag as the main path, server API for an assisted integration | Either publish and version the SDK or remove public install directions that rely on it |
| Additional product scope | Existing dashboards and MCP available during the pilot as needed | Rank Stripe, exports, funnels, teams, and MCP work after feedback from actual users |

Code references: [Architecture](ARCHITECTURE.md), [Events](EVENTS.md), [Install guide](apps/web/src/app/docs/install/page.tsx), [Revenue guide](apps/web/src/app/docs/revenue/page.tsx), [SDK manifest](packages/revtrail/package.json).

## 3. Evidence and unknowns

### Verified in the baseline audit

- 226 Vitest tests across 58 files passed. Typecheck and all three Chromium end-to-end tests passed.
- The local browser suite went from signup to script install and collected events, attributed a locally signed Dodo test payment, reached the API and MCP endpoint, and checked cross-account access.
- Next.js and OpenNext packaging passed with an isolated Postgres database available. Running the plain build without a database failed during demo prerendering. The build and deploy environment therefore matter even if the marketing page itself is static.
- Lint exited successfully with 94 warnings and three informational diagnostics in the baseline. Treat warnings separately from release failures.
- Both documented public names, `revtrail.app` and `e.revtrail.app`, returned `NXDOMAIN` during the audit. The checked-in tracker manifest uses a placeholder Hyperdrive ID. Confirm the actual staging and production destinations with the owner.
- A direct local reproduction showed an early payment remained unattributed after its visit was stored. Recording a control payment after the visit attributed it correctly.

### Work in the current checkout

The local attribution patch adds a pending visitor field, migration 0003, and reconciliation in the tracker writer. It records revenue immediately and attaches it to an eligible visit when one becomes available, moving linked refunds with the sale. The Revenue dashboard shows unmatched sales as Unattributed and leaves them out of landing-page totals. The configured local build, typecheck, 227 Vitest tests, and all three Chromium end-to-end tests passed. The expanded browser test signs a 12.99 USD payment and a 2.00 USD refund before installing the tracker, then verifies 10.99 USD net against the newsletter UTM source and checks that a replay leaves the total alone. A separate check against disposable PostgreSQL 17 reconciled eight overlapping visit and payment writes. Code review, representative load testing, and a real staging payment and refund still gate release. Historical payments without the original visitor ID remain outside automatic repair.

### Unknowns that change the schedule

| Unknown | Resolve with | Impact |
|---|---|---|
| Who owns Cloudflare, DNS, Postgres, a Dodo test merchant, and transactional email? | Confirm account and access at the start of the day. Assign an owner for each service. | Lack of access moves the end-of-day target to a verified local release candidate. |
| Is any environment already receiving customer data? | Confirm actual deployed URLs, Worker names, and database ownership before any migration. | Sets the migration window, backup needs, and rollback procedure. |
| Can a real pilot site carry the visitor ID to checkout? | Trace a real checkout with a named pilot or representative site. | May expose an integration gap that matters more than extra features. |
| What proportion of real sales can be matched? | Compare Dodo payments with tracked visits in the pilot and classify misses. | Determines whether attribution is useful enough to charge for. |
| Can auth email and checkout work outside the test harness? | Verify receipt through a staging mailbox and complete a Dodo test checkout. | Required for invitations. |
| What is the actual throughput and lag? | Measure on staging and in the pilot using queue and database metrics. | Required for a credible public launch decision. |

## 4. Day-one plan and go/no-go

Assume 6–8 focused working hours. Run provider setup alongside existing local checks where practical. Reorder tasks based on who has account access.

| Window | Work | Checkpoint |
|---|---|---|
| 0:00–0:30 | Confirm pilot scope, existing environments, account owners, and staging URL. Choose one tester, campaign label, and currency. | A named owner and known environment for each external dependency, or a recorded blocker. |
| 0:30–3:00 | Review and finish attribution fix and migration. Run targeted regression, typecheck, and full automated checks. | Early payment, late visit, linked refund, duplicate, later visit, and cross-site cases pass. |
| 3:00–5:30 | Wire staging database and Workers, apply migration, verify email, install on a controlled site, and run the real Dodo test flow. | Dashboard shows the expected source and net revenue from a real test purchase and refund. |
| 5:30–7:00 | Verify a second tenant cannot access the pilot site. Check logs, queues, and staging restart or rollback path. Capture evidence and the next decision. | A reproducible handoff or a named blocker with its next action. |

### If time or access runs out

1. Preserve the tested code and add the exact command, last output, and any failing check to the handoff.
2. Keep staging and invitations pending when account access, real delivery, or data correctness is unresolved.
3. If an external deadline demands something visible today, share the seeded demo or a waitlist and label sample data.
4. Defer marketing redesign, more reports, new integrations, and SDK publication before cutting verification of money or access.

## 5. P0 attribution requirements

### Behavior

1. Record one monetary event per site and payment identifier. A duplicate must leave the amount, currency, and original attribution unchanged.
2. Match a supplied visitor ID within the same site. Pick the latest eligible session at or before the provider's timestamp. Use a deterministic tie-breaker when timestamps match.
3. If no eligible session exists, record the money in the unattributed bucket and keep the minimum visitor reference needed for reconciliation. A later tracker batch containing an eligible session must attach the original sale without requiring a webhook replay.
4. A session beginning after the payment must leave it pending. If the visit is absent because the visitor ID was missing, the sale stays unattributed. The dashboard must still account for the money in totals.
5. A linked refund must use its original sale's attribution. Partial refunds retain their own amount. If the refund arrives while the sale is pending, move it with the sale when the match is found. If the provider sends a refund before the original payment, test the same final result when the payload has sufficient amount and currency.
6. Tracker and revenue writes can overlap and retry. Review the per-site transaction lock, deterministic lock ordering, queue retries, and the index used for the pending lookup. Benchmark a busy single site before increasing pilot traffic.
7. Treat re-attribution of an already matched sale when an even more recent eligible session appears later as a separate decision. The pilot fix resolves missing matches. Write down how large this gap is if it appears during the pilot.
8. Never guess a missing visitor ID from email. Previously recorded events without a retained visitor reference need a separate, evidence-based backfill decision.

### Acceptance matrix

| Scenario | Expected result |
|---|---|
| Visit first, then valid payment | Source and landing page match the visit. One payment row appears. |
| Payment first, then eligible visit | One unattributed payment becomes one attributed payment. Site-wide revenue stays constant. |
| Payment first, then a later session only | The sale stays unattributed. |
| Same visitor string exists on another site | That site has no effect on attribution or visibility. |
| Refund while original is pending | Sale and refund move together. For a 12.99 USD sale and 2.00 USD refund, net is 10.99 USD. |
| Duplicate webhook or collector retry | Payments, refunds, event counts, and net amounts are counted once. |
| Missing visitor metadata | Gross and net totals are correct under unattributed revenue. The test run records the missing metadata as the reason. |
| Provider sends timestamps out of receipt order | Link by provider occurrence time and eligible session, with the correct site scope. |
| Multiple currencies | Show separate totals per currency. No silent summation across currencies. |
| Parallel writes on real Postgres | Whichever committed path runs second can complete the attribution. Check for lock waits or queue retries under representative load. |

References: [Revenue writer](apps/web/src/lib/revenue/record.ts), [Tracker writer](apps/tracker/src/writer.ts), [Revenue queries](apps/web/src/lib/queries/revenue.ts), [Webhooks](apps/web/src/app/api/webhooks/dodo/%5BsiteId%5D/route.ts), [Browser tests](e2e/app.spec.ts).

## 6. Staging release runbook

### Inventory and preflight

| Surface | Needed for staging | Evidence to capture |
|---|---|---|
| Web Worker | Application URL, auth URL and secret, database connection, app and tracker URLs, OAuth config and required service bindings | URL, release SHA, login page, email-receipt confirmation |
| Tracker Worker | Real Hyperdrive binding, events queue, dead-letter queue, rate-limit bindings, built script asset | Tracker URL, health response, script version or SHA, queue write evidence |
| Database | Staging-specific database with migrations and controlled demo fixtures if the build still needs them | Environment name, applied migration number, migration command output without secrets |
| Dodo | Test mode, distinct site attribution signing secret and account-billing configuration where needed | Test event and payment IDs, delivery status, redacted webhook details |
| Email and Redis | Deliverable email sender for verification and configured staging rate-limit backend where required | Mailbox receipt and sanitized error logs |
| CI | Typecheck, automated tests, migrated isolated database, browser suite, packaging | Commit SHA and pass/fail links |

Use [the env example](.env.example), [the setup guide](README.md), and the [web](apps/web/wrangler.jsonc) and [tracker](apps/tracker/wrangler.jsonc) manifests for exact variable and binding names. The current production-mode env validation can require Dodo billing, Redis, email sender, and OAuth configuration even when the pilot is free. Use test credentials where supported. Record any validation blocker instead of bypassing it.

### Commands and sequence

1. Check the working tree and record the SHA being tested. Run `bun run typecheck`, `bun run test`, and `bun run lint`. Report failing checks and distinguish existing warnings from regressions.
2. Run `bun run test:e2e` against an isolated local database whose name ends in `_e2e`. The harness drops schemas. Never point it at staging or production.
3. Run `bun run build` and the web OpenNext build using explicit build configuration. Until the demo dependency is removed, use an isolated, migrated build database. Prefer a deterministic demo fixture or a runtime-only demo read as the lasting fix.
4. Confirm the migration target and its backups. Apply migration 0003 before deploying workers that reference the new column. For a large existing events table, check the index build and lock impact first.
5. Target the approved staging resources explicitly. Deploy the web and tracker from the same candidate. Keep test and production endpoints, data, and credentials separate. Avoid a mixed rollout window where only one worker is running the attribution patch.
6. Run the staging smoke test below and check queue backlog, failed deliveries, and DB errors. Collect evidence with sensitive values redacted.
7. Record the previous Worker versions and deployment owner. If the rollout fails, roll back application code and leave the additive DB column in place until a later reviewed cleanup. Inspect and account for payments accepted during the rollout before declaring recovery.

### Staging smoke test

1. Visit the staging app and tracker health endpoint. Verify the app is serving the expected candidate and the browser can load the tracker asset.
2. Register a fresh account. Receive the verification email, open it, sign in, and create one site.
3. Follow the script-tag install instructions on a controlled site. Visit from a URL carrying a unique campaign label. Confirm first-event status and the expected source in the UI.
4. Start a real Dodo **test-mode** checkout from that browser. Pass the visitor ID in checkout metadata. Compare the provider payment identifier, timestamp, amount, and currency to the dashboard row.
5. Send a partial refund through the provider and check the linked source and net amount. Replay the payment webhook and check that totals stay unchanged.
6. Verify a second account cannot access the first site's dashboard or scoped API data. Check the collected signals, queues, and dead-letter status.
7. Log the install-to-first-event and payment-to-dashboard intervals. Save the candidate SHA, redacted IDs, UTC timestamps, expected/actual amounts and source, and a pass/fail outcome.

## 7. Pilot operating plan

- **Participants:** 2–3 named Dodo users. Start with one site each, one checkout path, and a person who can make site changes.
- **Onboarding:** Give them the exact script and Dodo steps. Conduct one assisted install and one self-serve install if possible. Record where people get stuck.
- **Pilot period:** Review at day 7 or after each participant records a test purchase and one meaningful live campaign, whichever comes later.
- **Support:** Pick one owner and one support channel. Tell participants what Revtrail captures, what attribution can miss, and what to send if a sale looks wrong. Use redacted IDs and timestamps.
- **Success evidence:** At least two independent installs, one correctly attributed purchase per install, and no unexplained ledger mismatch in the reviewed sample. A customer should be able to explain a campaign decision they made with the report. Treat these as proposed pilot criteria and record the sample size.
- **Weekly decision:** Continue if the flow works and the report changes decisions. Fix onboarding if people can't reach a first event or checkout. Fix attribution or positioning if buyers make it through the flow and the result is unreliable or unhelpful.
- **Pause triggers:** Incorrect money, cross-tenant exposure, or systemic event loss. Pause new invitations, preserve evidence, and assign an owner for impact assessment and recovery.

### Metrics to instrument or record

| Measure | Definition | Use |
|---|---|---|
| First-event activation | Sites with a persisted pageview divided by sites installed, with time from setup to first event | Diagnose install friction and collection delays |
| Payment completeness | Eligible provider test payment IDs received and present in storage, compared with Dodo test delivery records | Spot lost deliveries and duplicate processing |
| Attribution coverage | Matched purchases divided by eligible purchases with visitor metadata, alongside the percentage with missing metadata | Separate checkout instrumentation gaps from reconciliation gaps |
| Reconciliation latency | Time from an eligible late visit becoming available to the payment getting its attributed session | Verify the fix and identify queue or lock delays |
| Refund correctness | Gross less refunds equals displayed net for the same site and currency | Detect financial discrepancies |
| Queue health | Ingestion failures, retry count, dead-letter depth, and oldest unprocessed message | Identify delayed or missing events |
| Support effort | Number of manual interventions and minutes spent per install | Decide where self-serve onboarding needs investment |

Start with one manually reviewed ledger on staging. Add automated alerts ahead of paid launch. For the pilot, have an owner investigate any dead-letter event, missing known test payment, or incorrect credential scope.

## 8. Paid public launch gates

| Gate | Release evidence |
|---|---|
| A customer can self-serve | An independent tester signs up, verifies email, installs, and sees first event using the public guide. Test an install with incorrect configuration and verify it gives actionable feedback. |
| Revenue is trustworthy | Reviewed real-world payment and refund samples reconcile with Dodo. Missing metadata and unattributed revenue are visible and understandable. Deduplication and retry handling hold under staging load. |
| Revtrail's own billing works | Checkout, redirects, plan updates, renewals, failed payments, cancellation, and account state match. Verify monthly reset and limits across browser and server events. Confirm plan copy reflects behavior. |
| Privacy and account controls are clear | Document storage, retention, deletion, and recovery. Decide whether Dodo email should be stored as a visitor identifier, then align implementation and copy. Verify deletion and isolation across supported routes. |
| Someone can operate the service | QA is reproducible in CI. A named owner sees ingestion and webhook failures, can replay safely, and has practiced migration, rollback, and restoring a backup in a safe environment. |
| Public promise matches the product | Pricing and setup pages describe the supported payment path, limits, and data collected. SDK release or docs scope is resolved. A support channel and its owner are published. |

The checked-in catalog currently defines Free at 1 site and 10,000 events/mo, Starter at USD 9 for 5 sites and 100,000 events/mo, and Growth at USD 19 for 10 sites and 1,000,000 events/mo. Validate what quota warnings and enforcement do before treating these as final customer-facing terms. [Plan catalog](apps/web/src/lib/plans.ts)

## 9. Decisions and ownership

| Decision | Recommended default | Owner / timing |
|---|---|---|
| Is the one-day deadline for the work session or a public announcement? | Treat it as a work session. Use demo or waitlist for a fixed external date if staging is blocked. | Product owner, first 30 min |
| Who gets access? | 2–3 named Dodo users with checkout control and one site each. | Product owner, before invitations |
| What is the supported installation? | Script tag plus manually tested Dodo integration. | Engineering, today |
| Which hosts and accounts are canonical? | Confirm registrar, staging URL, Worker names, DB, and merchant. | Infrastructure owner, first 30 min |
| What counts as launch success? | Early attribution fix reviewed, staging smoke passed, and one observer can explain the result. | Product + engineering, end of day |
| What historic attribution do we repair? | Recover only where the original visitor ID and timestamp can be proven. Record the rest as unattributed. | Product + engineering, after first sample |
| Do we publish the SDK? | Decide after the first installs. Publish only if it removes actual setup friction and can be versioned and supported. | Engineering, before paid launch |
| What about users on Stripe or other providers? | Offer the existing server API selectively. Rank native integration by concrete pilot demand. | Product, after pilot |
| When do we charge? | When every paid-launch gate has evidence and the owner accepts the remaining risks. | Product owner, launch review |

## 10. End-of-day handoff

Copy the following into the next session, issue, or release record:

- **Decision needed tomorrow:** invite pilot, fix a named blocker, or share a demo/waitlist.
- **Release candidate:** commit SHA, branch, and paths of uncommitted work.
- **Local evidence:** exact commands, pass/fail counts, and the regression case results.
- **Staging evidence:** web URL, tracker URL, migration version, test payment/refund IDs and timestamps, expected/actual attribution and net revenue. Use redacted identifiers if shared outside the team.
- **Open blockers:** affected gate, dependency, owner, and next action. Distinguish access, implementation, and verification.
- **Follow-on work:** estimate the next slice from the unresolved requirements and any pilot feedback.

**Promotion rule:** A local green build earns a staging attempt. A successful real staging install and Dodo payment/refund earn a small invitation list. Billing opens after the paid-launch gates pass.
