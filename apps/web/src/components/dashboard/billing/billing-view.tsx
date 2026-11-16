import { Badge, CheckIcon, Inner, Notice, Section, SettingsStack } from "@/components/dashboard/ui";
import type { PlanConfig } from "@/lib/plans";
import type { BillingOverview } from "@/lib/queries/billing";
import styles from "./billing.module.css";
import { BillingControls } from "./billing-controls";
import { SiteUsage, UsageMeter } from "./usage-meter";

export function BillingView({
  overview,
  plans,
}: {
  overview: BillingOverview;
  plans: PlanConfig[];
}) {
  const renewalDate = overview.subscription?.currentPeriodEnd
    ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(
        new Date(overview.subscription.currentPeriodEnd),
      )
    : null;
  const onHold = overview.subscription?.status === "on_hold";

  return (
    <SettingsStack>
      {(overview.overLimit || onHold) && (
        <Notice tone="warning" role="status">
          <strong>
            {onHold ? "Your subscription is on hold." : "You’re over your monthly event allowance."}
          </strong>{" "}
          {onHold
            ? "Update your payment method in Manage billing to restore your plan."
            : "New events are paused until your next month or a plan upgrade."}
        </Notice>
      )}

      <Section
        index={0}
        title="Current plan"
        description="Update your payment method and download invoices in the billing portal."
      >
        <div className={styles.summary}>
          <div>
            <div className={styles.planName}>
              <h3>{overview.plan.name}</h3>
              {overview.subscription?.status && (
                <Badge tone={overview.subscription.status === "active" ? "success" : "neutral"}>
                  {formatStatus(overview.subscription.status)}
                </Badge>
              )}
            </div>
            <p className={styles.planPrice}>
              {overview.plan.monthlyPriceUsd === 0
                ? "Free"
                : `$${overview.plan.monthlyPriceUsd} / month`}
              {renewalDate && (
                <span>
                  {" · "}
                  {overview.subscription?.cancelAtPeriodEnd ? "Cancels" : "Renews"} {renewalDate}
                </span>
              )}
            </p>
          </div>
          <BillingControls
            action="portal"
            disabled={!overview.subscription?.dodoCustomerId}
            label="Manage billing"
            variant="secondary"
          />
        </div>
      </Section>

      <Section
        index={1}
        title="This month’s usage"
        description={`UTC month · ${overview.month}`}
        plain
      >
        <Inner>
          <UsageMeter events={overview.events} limit={overview.plan.eventsPerMonth} />
        </Inner>
        <Inner>
          {overview.sites.length > 0 ? (
            <SiteUsage sites={overview.sites} />
          ) : (
            <p className={styles.noSites}>Create a site to start tracking monthly usage.</p>
          )}
        </Inner>
      </Section>

      <Section
        index={2}
        title="Choose a plan"
        description="Choose the event and site allowance that fits your needs."
        plain
      >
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
              <article className={styles.planCard} data-current={isCurrent} key={plan.id}>
                <div className={styles.planTop}>
                  <h3>{plan.name}</h3>
                  {isCurrent && <Badge tone="accent">Current</Badge>}
                </div>
                <p className={styles.price}>
                  ${plan.monthlyPriceUsd}
                  <span> / month</span>
                </p>
                <ul>
                  <li>
                    <CheckIcon /> {plan.eventsPerMonth.toLocaleString("en-US")} events / month
                  </li>
                  <li>
                    <CheckIcon /> {plan.siteLimit} {plan.siteLimit === 1 ? "site" : "sites"}
                  </li>
                </ul>
                <BillingControls
                  action={action}
                  disabled={isCurrent || (action === "checkout" && plan.id === "free")}
                  label={actionLabel}
                  plan={plan.id}
                  variant={isCurrent ? "secondary" : "primary"}
                  block
                />
              </article>
            );
          })}
        </div>
      </Section>
    </SettingsStack>
  );
}

function formatStatus(status: NonNullable<BillingOverview["subscription"]>["status"]) {
  return status.replaceAll("_", " ").replace(/^\w/, (letter) => letter.toUpperCase());
}
