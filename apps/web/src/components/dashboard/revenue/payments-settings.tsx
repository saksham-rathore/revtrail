import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { connectDodoIntegration, disconnectDodoIntegration } from "@/lib/revenue/actions";
import { getDodoIntegrationStatus } from "@/lib/revenue/integrations";
import { CopyWebhookUrl } from "./copy-webhook-url";
import styles from "./payments-settings.module.css";

export async function PaymentsSettings({ site }: { site: { id: string } }) {
  const [integration, env] = await Promise.all([
    getDodoIntegrationStatus(await getDb(), site.id),
    Promise.resolve(getEnv()),
  ]);
  const webhookUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")}/api/webhooks/dodo/${site.id}`;
  const status = integration?.status ?? "disconnected";

  return (
    <section
      className={`dashboard-card settings-section ${styles.section}`}
      aria-labelledby="payments-title"
    >
      <div className="settings-section-header">
        <h2 id="payments-title">Payments</h2>
        <p>Connect Dodo Payments to attribute revenue to the visitors who became customers.</p>
      </div>

      <div className={styles.statusRow}>
        <span className={styles.statusLabel}>Dodo Payments</span>
        <span
          className={`${styles.status} ${status === "active" ? styles.statusActive : status === "pending" ? styles.statusPending : styles.statusDisconnected}`}
        >
          <span className={styles.statusDot} aria-hidden="true" />
          {status === "active"
            ? "Active"
            : status === "pending"
              ? "Waiting for first webhook"
              : "Not connected"}
        </span>
      </div>

      <div className={styles.setupGrid}>
        <div className={styles.instructions}>
          <h3>Webhook endpoint</h3>
          <p>Add this URL in your Dodo Payments dashboard.</p>
          <div className={styles.urlRow}>
            <code>{webhookUrl}</code>
            <CopyWebhookUrl value={webhookUrl} />
          </div>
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

        <div className={styles.connectPanel}>
          <h3>{integration ? "Update signing secret" : "Connect Dodo Payments"}</h3>
          <p>The signing secret is encrypted before it is stored.</p>
          <form action={connectDodoIntegration} className={styles.secretForm}>
            <input type="hidden" name="siteId" value={site.id} />
            <label htmlFor={`dodo-secret-${site.id}`}>Webhook signing secret</label>
            <input
              id={`dodo-secret-${site.id}`}
              className="settings-input"
              type="password"
              name="webhookSecret"
              minLength={8}
              maxLength={500}
              autoComplete="new-password"
              placeholder="whsec_…"
              required
            />
            <button className="dashboard-button" type="submit">
              {integration ? "Save new secret" : "Connect Dodo"}
            </button>
          </form>
          {integration && (
            <form action={disconnectDodoIntegration} className={styles.disconnectForm}>
              <input type="hidden" name="siteId" value={site.id} />
              <button className="dashboard-button secondary" type="submit">
                Disconnect Dodo
              </button>
            </form>
          )}
        </div>
      </div>

      <div className={styles.snippetSection}>
        <h3>Pass the visitor ID to checkout</h3>
        <p>
          Send the ID from the browser to your server, then include it in the Dodo checkout
          metadata.
        </p>
        <pre>
          <code>{`// In the browser, add the visitor id to the checkout request:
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
const metadata = { revtrail_vid: visitorId };`}</code>
        </pre>
      </div>
    </section>
  );
}
