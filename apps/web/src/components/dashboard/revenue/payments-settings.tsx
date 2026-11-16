import {
  Button,
  CodeBlock,
  CopyField,
  Field,
  Inner,
  Input,
  Section,
} from "@/components/dashboard/ui";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { connectDodoIntegration, disconnectDodoIntegration } from "@/lib/revenue/actions";
import { getDodoIntegrationStatus } from "@/lib/revenue/integrations";
import styles from "./payments-view.module.css";

type PaymentsStatus = "active" | "pending" | "disconnected";

const checkoutSnippet = `// In the browser, add the visitor id to the checkout request:
const checkoutBody = {
  metadata: { revtrail_vid: trail.visitorId() },
};
await fetch("/api/checkout", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ visitorId: checkoutBody.metadata.revtrail_vid }),
});

// In your server route, read the id from the request body and pass it to Dodo:
const { visitorId } = await request.json();
const metadata = { revtrail_vid: visitorId };`;

export async function PaymentsSettings({
  site,
  index = 1,
}: {
  site: { id: string };
  index?: number;
}) {
  const [integration, env] = await Promise.all([
    getDodoIntegrationStatus(await getDb(), site.id),
    Promise.resolve(getEnv()),
  ]);
  const webhookUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")}/api/webhooks/dodo/${site.id}`;
  return (
    <PaymentsSettingsView
      siteId={site.id}
      webhookUrl={webhookUrl}
      status={integration?.status ?? "disconnected"}
      hasIntegration={Boolean(integration)}
      index={index}
    />
  );
}

/** Presentational payments settings, fed fixtures in previews. */
export function PaymentsSettingsView({
  siteId,
  webhookUrl,
  status,
  hasIntegration,
  index = 1,
}: {
  siteId: string;
  webhookUrl: string;
  status: PaymentsStatus;
  hasIntegration: boolean;
  index?: number;
}) {
  return (
    <Section
      id="payments"
      titleId="payments-title"
      index={index}
      title="Payments"
      description="Connect Dodo Payments to attribute revenue to the visitors who became customers."
      plain
      actions={
        <span className={styles.status} data-status={status}>
          <span className={styles.dot} aria-hidden="true" />
          {status === "active"
            ? "Active"
            : status === "pending"
              ? "Waiting for first webhook"
              : "Not connected"}
        </span>
      }
    >
      <Inner>
        <div className={styles.setup}>
          <div className={styles.column}>
            <h3>Webhook endpoint</h3>
            <p>Add this URL in your Dodo Payments dashboard.</p>
            <CopyField value={webhookUrl} label="Webhook URL" />
            <ol className={styles.steps}>
              <li>
                Open <strong>Dodo dashboard → Developer → Webhooks</strong> and add an endpoint.
              </li>
              <li>Paste the endpoint URL above.</li>
              <li>
                Subscribe to <code>payment.succeeded</code> and <code>refund.succeeded</code>.
              </li>
              <li>Copy the endpoint signing secret and paste it here.</li>
            </ol>
          </div>

          <div className={styles.column}>
            <h3>{hasIntegration ? "Update signing secret" : "Connect Dodo Payments"}</h3>
            <p>The signing secret is encrypted before it is stored.</p>
            <form action={connectDodoIntegration} className={styles.secretForm}>
              <input type="hidden" name="siteId" value={siteId} />
              <Field label="Webhook signing secret" htmlFor={`dodo-secret-${siteId}`}>
                <Input
                  id={`dodo-secret-${siteId}`}
                  type="password"
                  name="webhookSecret"
                  minLength={8}
                  maxLength={500}
                  autoComplete="new-password"
                  placeholder="whsec_…"
                  required
                />
              </Field>
              <Button type="submit">{hasIntegration ? "Save new secret" : "Connect Dodo"}</Button>
            </form>
            {hasIntegration && (
              <form action={disconnectDodoIntegration}>
                <input type="hidden" name="siteId" value={siteId} />
                <Button type="submit" variant="secondary">
                  Disconnect Dodo
                </Button>
              </form>
            )}
          </div>
        </div>
      </Inner>
      <Inner>
        <details className={styles.snippet}>
          <summary>
            <span>
              <strong>Pass the visitor ID to checkout</strong>
              <span>
                Send the ID from the browser to your server, then include it in the Dodo checkout
                metadata.
              </span>
            </span>
          </summary>
          <CodeBlock code={checkoutSnippet} />
        </details>
      </Inner>
    </Section>
  );
}
