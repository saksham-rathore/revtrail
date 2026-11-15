# revtrail

`revtrail` is a small browser and server SDK for Revtrail. The browser entry bundles the existing tracker modules, so it sends the same pageview, custom event, identify, and engagement payloads as the script tag.

## Install locally

This package is not published to npm yet. Build it from the monorepo:

```sh
cd packages/revtrail
bun run build
```

Then install the local package into an application with npm:

```sh
npm install /path/to/traceitwell/packages/revtrail
```

React is an optional peer dependency (`react` 18 or newer). The server entry has no runtime dependencies.

## Browser

```ts
import { identify, init, track, visitorId } from "revtrail";

init({
  site: "site_…", // use the site ID from Revtrail
  endpoint: "https://e.revtrail.app/collect", // optional
});

track("checkout_started", { plan: "pro" });
identify("user_123");
const id = visitorId();
```

The default endpoint is `https://e.revtrail.app/collect`. Collection is skipped on localhost unless `allowLocalhost: true` is set. Calls made during server rendering are no-ops. Repeated `init` calls are ignored. If the script tag has already installed `window.trail`, the SDK delegates to it instead of starting another tracker.

## React

Place the component in a client component. It renders nothing and initializes in an effect:

```tsx
import { Revtrail } from "revtrail/react";

export function Analytics() {
  return <Revtrail site="site_…" />;
}
```

Use the hook to call the browser API from components:

```tsx
"use client";

import { useRevtrail } from "revtrail/react";

export function SignupButton() {
  const { track } = useRevtrail();
  return <button onClick={() => track("signup")}>Sign up</button>;
}
```

## Next.js App Router

Render the component in `app/layout.tsx`. The core watches History API path changes, including the route updates committed by `next/navigation`:

```tsx
import Revtrail from "revtrail/next";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Revtrail site="site_…" />
        {children}
      </body>
    </html>
  );
}
```

## Dodo Payments checkout attribution

Read the visitor ID in the browser and pass it to your server when you create a Dodo checkout session. `withRevtrail` returns a fresh params object, preserves other metadata, and keeps an existing `revtrail_vid` if one is already set.

```ts
// Browser: send the current ID to your server.
await fetch("/api/checkout", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ revtrail_vid: visitorId() }),
});
```

```ts
// Server, after validating the request body.
import { withRevtrail } from "revtrail/dodo";

const requestBody = await request.json();
const session = await dodo.checkoutSessions.create(
  withRevtrail(
    {
      product_cart: [{ product_id: "pdt_example", quantity: 1 }],
      return_url: "https://example.com/thanks",
    },
    requestBody.revtrail_vid,
  ),
);
```

`getVisitorIdFromRequest(request)` reads the direct JSON body field `revtrail_vid`, the `x-revtrail-vid` header, or the `rt_vid` cookie, in that order. The browser package exposes `visitorId()` for sending the ID in a JSON body or header. Dodo includes checkout metadata with the payment event; keep `revtrail_vid` when handling the verified payment webhook.

See Dodo's [checkout session configuration](https://docs.dodopayments.com/features/checkout#checkout-session-configuration) for the metadata field.

## Server revenue events

Call `revenue` from a trusted server handler after verifying the payment webhook. `amount` is an integer in the currency's minor unit (for example, cents); `occurredAt` accepts an ISO date string or a `Date`.

```ts
import { createRevtrail } from "revtrail/server";

const revtrail = createRevtrail({
  apiKey: process.env.REVTRAIL_API_KEY!,
  // Optional. Defaults to https://revtrail.app.
});

await revtrail.revenue({
  siteId: "site_…",
  visitorId: verifiedPayment.metadata.revtrail_vid,
  amount: verifiedPayment.totalAmount,
  currency: verifiedPayment.currency,
  paymentId: verifiedPayment.paymentId,
  kind: "payment",
  occurredAt: verifiedPayment.createdAt,
});
```

The client sends `POST /api/v1/revenue` with a Bearer API key. It retries one time for server errors. `RevtrailHttpError`, `RevtrailTimeoutError`, and `RevtrailNetworkError` are exported from `revtrail/server` for handling failures.

## Server custom events

Use a write API key to send custom events from trusted server code. Pass either `visitorId` or `userId`; `userId` resolves to the most recently seen visitor for the site. Each call gets a stable `eventId` before the request, so the SDK's one retry cannot create a second event.

```ts
await revtrail.track({
  siteId: "site_…",
  userId: "user_123",
  name: "invoice_paid",
  props: { total: 1299 },
});
await revtrail.trackBatch([
  { siteId: "site_…", visitorId: "visitor_123", name: "report_created" },
  {
    siteId: "site_…",
    userId: "user_123",
    name: "invoice_paid",
    eventId: "b1e316f3-1ff2-4522-99d4-75d74c78e705",
  },
]);
```

`POST /api/v1/events` accepts one event or batches of up to 100. `occurredAt` must be within the past 7 days or 5 minutes in the future. Server events use the linked session's entry path and the site's configured hostname; if no visitor session resolves, both IDs are stored as `unattributed` and the required path is `/`.
