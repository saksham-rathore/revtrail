import { eq } from "@revtrail/db";
import { account } from "@revtrail/db/schema";
import { headers } from "next/headers";
import Link from "next/link";
import { AccountSettings } from "@/components/dashboard/account/account-settings";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/site-access";
import "./account.css";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ linkError?: string }>;
}) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  const requestHeaders = await headers();
  const [accounts, currentSession, activeSessions] = await Promise.all([
    getDb().then((db) =>
      db
        .select({ id: account.id, providerId: account.providerId, password: account.password })
        .from(account)
        .where(eq(account.userId, user.id)),
    ),
    auth.api.getSession({ headers: requestHeaders }),
    auth.api.listSessions({ headers: requestHeaders }),
  ]);

  const sessions = activeSessions.map((session) => ({
    id: session.id,
    userAgent: session.userAgent ?? null,
    createdAt: new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(
      session.createdAt,
    ),
    isCurrent: session.token === currentSession?.session.token,
  }));

  return (
    <div className="revtrail-dashboard account-screen">
      <header className="account-topbar">
        <Link href="/dashboard" className="account-back-link">
          ← Back to dashboard
        </Link>
      </header>
      <main className="account-content">
        <div className="account-page-heading">
          <p className="dashboard-muted">Your account</p>
          <h1>Account settings</h1>
          <p>Manage your profile, sign-in methods, and active sessions.</p>
          <p>
            <Link href="/dashboard/account/billing">View billing and usage</Link>
          </p>
          <p>
            <Link href="/dashboard/account/api-keys">Manage API keys →</Link>
          </p>
        </div>
        <AccountSettings
          user={{ id: user.id, name: user.name, email: user.email }}
          initialLinkError={
            query.linkError ? "Could not connect that login. You can try again." : ""
          }
          credentialAccount={accounts.some(
            (item) => item.providerId === "credential" && Boolean(item.password),
          )}
          socialAccounts={accounts
            .filter((item) => item.providerId === "github" || item.providerId === "google")
            .map(({ id, providerId }) => ({ id, providerId }))}
          sessions={sessions}
        />
      </main>
    </div>
  );
}
