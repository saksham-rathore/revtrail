import { eq } from "@revtrail/db";
import { account } from "@revtrail/db/schema";
import { headers } from "next/headers";
import { AccountHeading } from "@/components/dashboard/account/account-frame";
import { AccountSettings } from "@/components/dashboard/account/account-settings";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/site-access";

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
    <>
      <AccountHeading title="Account settings">
        Manage your profile, appearance, sign-in methods, and active sessions.
      </AccountHeading>
      <AccountSettings
        user={{ id: user.id, name: user.name, email: user.email }}
        initialLinkError={query.linkError ? "Could not connect that login. You can try again." : ""}
        credentialAccount={accounts.some(
          (item) => item.providerId === "credential" && Boolean(item.password),
        )}
        socialAccounts={accounts
          .filter((item) => item.providerId === "github" || item.providerId === "google")
          .map(({ id, providerId }) => ({ id, providerId }))}
        sessions={sessions}
      />
    </>
  );
}
