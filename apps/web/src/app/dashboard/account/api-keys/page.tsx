import { AccountHeading } from "@/components/dashboard/account/account-frame";
import { ApiKeysView } from "@/components/dashboard/api-keys/api-keys-view";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { listUserApiKeys } from "@/lib/mcp/queries";
import { listSites } from "@/lib/queries/sites";
import { requireUser } from "@/lib/site-access";

export default async function ApiKeysPage() {
  const user = await requireUser();
  const db = await getDb();
  const [keys, sites] = await Promise.all([listUserApiKeys(db, user.id), listSites(db, user.id)]);

  return (
    <>
      <AccountHeading title="API keys">
        Connect an AI agent to your sites with a scoped key. New keys are read only by default.
      </AccountHeading>
      <ApiKeysView
        keys={keys}
        sites={sites.map(({ id, name, domain }) => ({ id, name, domain }))}
        appUrl={getEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}
      />
    </>
  );
}
