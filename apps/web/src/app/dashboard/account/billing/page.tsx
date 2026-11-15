import Link from "next/link";
import styles from "@/components/dashboard/billing/billing.module.css";
import { BillingView } from "@/components/dashboard/billing/billing-view";
import { getDb } from "@/lib/db";
import { getPlan } from "@/lib/plans";
import { BILLING_PLAN_IDS, getBillingOverview } from "@/lib/queries/billing";
import { requireUser } from "@/lib/site-access";

export default async function BillingPage() {
  const user = await requireUser();
  const overview = await getBillingOverview(await getDb(), user.id);
  const plans = BILLING_PLAN_IDS.map((id) => getPlan(id));

  return (
    <div className={`revtrail-dashboard ${styles.screen}`}>
      <header className={styles.topbar}>
        <Link href="/dashboard/account" className={styles.backLink}>
          Account settings
        </Link>
      </header>
      <main className={styles.content}>
        <div className={styles.heading}>
          <h1>Billing and usage</h1>
          <p>Review your plan, monthly event usage, and billing details.</p>
        </div>
        <BillingView overview={overview} plans={plans} />
      </main>
    </div>
  );
}
