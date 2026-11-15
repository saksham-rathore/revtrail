import Link from "next/link";
import { ApiKeysView } from "@/components/dashboard/api-keys/api-keys-view";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { listUserApiKeys } from "@/lib/mcp/queries";
import { listSites } from "@/lib/queries/sites";
import { requireUser } from "@/lib/site-access";
import "../account.css";

export default async function ApiKeysPage() {
  const user = await requireUser();
  const db = await getDb();
  const [keys, sites] = await Promise.all([listUserApiKeys(db, user.id), listSites(db, user.id)]);

  return (
    <div className="revtrail-dashboard account-screen">
      <header className="account-topbar">
        <Link href="/dashboard/account" className="account-back-link">
          ← Back to account settings
        </Link>
      </header>
      <main className="account-content">
        <div className="account-page-heading">
          <h1>API keys</h1>
          <p>
            Connect an AI agent to your sites with a scoped key. New keys are read only by default.
          </p>
        </div>
        <ApiKeysView
          keys={keys}
          sites={sites.map(({ id, name, domain }) => ({ id, name, domain }))}
          appUrl={getEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}
        />
      </main>
    </div>
  );
}
