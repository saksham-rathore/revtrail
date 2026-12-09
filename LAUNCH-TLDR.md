# Revtrail launch decision in two minutes

[Read the full launch spec](LAUNCH-SPEC.md)

**Today's scope is core attribution.** Install the tracker, record a tagged visit, match a Dodo payment and refund, and verify the right campaign and net amount in the dashboard. Include the case where the payment reaches Revtrail first. Once local checks pass, use staging to verify real Dodo delivery. Pilot invitations, billing, SDK publication, MCP, and launch polish can wait.

Revtrail answers which links and campaigns bring paying customers. The main flow works locally. The audit found that a payment could lose its campaign credit if it reached Postgres before the visit. The fix now passes local checks, including a new regression and overlapping writes on PostgreSQL 17. Review it, then verify it with a real Dodo test payment and refund on staging.

## Decide these today

| Decision | Default I'd choose | Change it if |
|---|---|---|
| What are we shipping? | Private pilot for 2–3 Dodo users, manually invited and supported. | You have a hard external deadline. Ship a demo or waitlist if the real tracking and payment gates are still red. |
| Who is it for? | Small SaaS operators already using Dodo on one website. | Named pilot users already need a different provider. The server revenue API is an option for an engineering-led pilot. |
| How do people install? | One script-tag walkthrough and one tested Dodo checkout example. | The pilot's stack can't carry the visitor ID that way. |
| Do we take money? | Keep the pilot free. | The paid-launch gates pass and there's a named owner for billing and support. |
| Do we have the accounts? | Confirm Cloudflare, a staging Postgres DB, Dodo test mode, and an email sender in the first 30 minutes. | If access is missing, identify the account owner and keep moving on local verification. |

## What to do with one day

1. **First 30 minutes.** Lock scope, pick a staging URL and test merchant, and check access.
2. **Next 2–3 hours.** Review the payment-before-visit patch and its migration. Check the evidence for the linked refund, duplicate delivery, later visit, and isolation between sites.
3. **Next 2–3 hours.** If access is ready, deploy the web and tracker to staging, apply the migration, and run the entire browser-to-Dodo flow on a clean site.
4. **Last 60–90 minutes.** Write down the release SHA, links, evidence, known gaps, and the next decision. Hand-invite pilot users only if staging passes.

**Stop conditions.** Hold invitations if a known test purchase gets the wrong source, a duplicate changes money, another tenant can see the data, the collector stops writing, or you can't confirm receipt of a real test webhook. If you have to cut something today, cut SDK publication, the marketing refresh, MCP work, and broader payment integrations.

The audit estimate was **1–2 focused weeks for an invite-only beta and 4–6 weeks total for a paid public launch** with one developer who knows the repo and has access to the accounts. One day can close the highest-risk gap and buy a reliable next decision. The reset tomorrow is a reason to leave a clean handoff today.
