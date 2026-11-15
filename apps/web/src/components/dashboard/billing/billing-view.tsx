import type { PlanConfig } from "@/lib/plans";
import type { BillingOverview } from "@/lib/queries/billing";
import styles from "./billing.module.css";
import { BillingControls } from "./billing-controls";

export function BillingView({
  overview,
  plans,
}: {
  overview: BillingOverview;
  plans: PlanConfig[];
}) {
  const usagePercent = Math.min(100, (overview.events / overview.plan.eventsPerMonth) * 100);
  const renewalDate = overview.subscription?.currentPeriodEnd
    ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(
        new Date(overview.subscription.currentPeriodEnd),
      )
    : null;

  return (
    <div className={styles.layout}>
      {(overview.overLimit || overview.subscription?.status === "on_hold") && (
        <section className={`${styles.banner} ${styles.warning}`} role="status">
          <strong>
            {overview.subscription?.status === "on_hold"
              ? "Your subscription is on hold."
              : "You’re over your monthly event allowance."}
          </strong>
          <span>
            {overview.subscription?.status === "on_hold"
              ? "Update your payment method in Manage billing to restore your plan."
              : "New events are paused until your next month or a plan upgrade."}
          </span>
        </section>
      )}

      <section className={`dashboard-card ${styles.summary}`}>
        <div>
          <h2>{overview.plan.name}</h2>
          <p className={styles.planPrice}>
            {overview.plan.monthlyPriceUsd === 0
              ? "Free"
              : `$${overview.plan.monthlyPriceUsd} / month`}
            {overview.subscription?.status && (
              <span className={styles.status}>{formatStatus(overview.subscription.status)}</span>
            )}
          </p>
          {renewalDate && (
            <p className={styles.period}>
              {overview.subscription?.cancelAtPeriodEnd ? "Cancels" : "Renews"} {renewalDate}
            </p>
          )}
        </div>
        <BillingControls
          action="portal"
          disabled={!overview.subscription?.dodoCustomerId}
          label="Manage billing"
          className="dashboard-button dashboard-button-secondary"
        />
      </section>

      <section className={`dashboard-card ${styles.usageCard}`}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>This month’s usage</h2>
            <p>UTC month · {overview.month}</p>
          </div>
          <strong>
            {overview.events.toLocaleString()}{" "}
            <span>/ {overview.plan.eventsPerMonth.toLocaleString()}</span>
          </strong>
        </div>
        <div
          className={styles.progress}
          role="progressbar"
          aria-label="Monthly events used"
          aria-valuemin={0}
          aria-valuemax={overview.plan.eventsPerMonth}
          aria-valuenow={Math.min(overview.events, overview.plan.eventsPerMonth)}
        >
          <span style={{ width: `${usagePercent}%` }} />
        </div>
        <div className={styles.siteUsageList}>
          {overview.sites.map((site) => (
            <div className={styles.siteUsageRow} key={site.id}>
              <div>
                <strong>{site.name}</strong>
                <span>{site.domain}</span>
              </div>
              <strong>{site.events.toLocaleString()}</strong>
            </div>
          ))}
          {overview.sites.length === 0 && (
            <p className="dashboard-help">Create a site to start tracking monthly usage.</p>
          )}
        </div>
      </section>

      <section className={styles.plansSection}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Choose a plan</h2>
            <p>Choose the event and site allowance that fits your needs.</p>
          </div>
        </div>
        <div className={styles.planGrid}>
          {plans.map((plan) => {
            const isCurrent = overview.plan.id === plan.id;
            const hasExistingSubscription = Boolean(
              overview.subscription?.dodoSubscriptionId &&
                (overview.subscription.status === "active" ||
                  overview.subscription.status === "on_hold" ||
                  (overview.subscription.status === "cancelled" &&
                    overview.subscription.cancelAtPeriodEnd)),
            );
            const action = hasExistingSubscription ? "change" : "checkout";
            const actionLabel = isCurrent
              ? "Current plan"
              : plan.eventsPerMonth > overview.plan.eventsPerMonth
                ? "Upgrade"
                : "Downgrade";
            return (
              <article
                className={`dashboard-card ${styles.planCard}${plan.id === "growth" ? ` ${styles.featured}` : ""}`}
                key={plan.id}
              >
                <div className={styles.planTop}>
                  <div>
                    <h3>{plan.name}</h3>
                    <p>
                      {plan.monthlyPriceUsd === 0 ? "Free" : `$${plan.monthlyPriceUsd}`}
                      {plan.monthlyPriceUsd > 0 && <span> / month</span>}
                    </p>
                  </div>
                  {isCurrent && <span className={styles.currentBadge}>Current</span>}
                </div>
                <ul>
                  <li>{plan.eventsPerMonth.toLocaleString()} events / month</li>
                  <li>
                    {plan.siteLimit} {plan.siteLimit === 1 ? "site" : "sites"}
                  </li>
                </ul>
                <BillingControls
                  action={action}
                  disabled={isCurrent || (action === "checkout" && plan.id === "free")}
                  label={actionLabel}
                  plan={plan.id}
                  className={
                    isCurrent ? "dashboard-button dashboard-button-secondary" : "dashboard-button"
                  }
                />
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function formatStatus(status: NonNullable<BillingOverview["subscription"]>["status"]) {
  return status.replaceAll("_", " ").replace(/^\w/, (letter) => letter.toUpperCase());
}
