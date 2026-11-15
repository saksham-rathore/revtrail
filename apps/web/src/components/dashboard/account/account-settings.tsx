"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { setAccountPassword } from "@/app/dashboard/account/actions";
import { authClient } from "@/lib/auth-client";
import { type AccountLink, canUnlinkAccount, getSessionAgentLabel } from "./account-helpers";

type AccountUser = { id: string; name: string; email: string };
type AccountSession = {
  id: string;
  userAgent: string | null;
  createdAt: string;
  isCurrent: boolean;
};

export function AccountSettings({
  user,
  credentialAccount,
  socialAccounts,
  sessions,
  initialLinkError,
}: {
  user: AccountUser;
  credentialAccount: boolean;
  socialAccounts: AccountLink[];
  sessions: AccountSession[];
  initialLinkError: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [revokeOnPasswordChange, setRevokeOnPasswordChange] = useState(false);
  const [sessionMessage, setSessionMessage] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [loginMessage, setLoginMessage] = useState("");
  const [loginError, setLoginError] = useState(initialLinkError);
  const [deleteError, setDeleteError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState("");
  const [goodbye, setGoodbye] = useState(false);

  const allAccounts: AccountLink[] = [
    ...(credentialAccount ? [{ id: "credential", providerId: "credential" }] : []),
    ...socialAccounts,
  ];

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("profile");
    setProfileMessage("");
    setProfileError("");
    try {
      const result = await authClient.updateUser({ name: name.trim() });
      if (result.error) {
        setProfileError(result.error.message || "Could not save your profile.");
        return;
      }
      setProfileMessage("Your profile has been saved.");
      router.refresh();
    } catch {
      setProfileError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    setPending("password");
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: revokeOnPasswordChange,
      });
      if (result.error) {
        setPasswordError(result.error.message || "Could not change your password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Your password has been changed.");
      router.refresh();
    } catch {
      setPasswordError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  async function setPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    setPending("set-password");
    try {
      const result = await setAccountPassword(newPassword);
      if (!result.success) {
        setPasswordError(
          result.error ?? "Could not set your password. Refresh the page and try again.",
        );
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Your password is ready. You can now sign in with email and password.");
      router.refresh();
    } catch {
      setPasswordError("Could not set your password. Refresh the page and try again.");
    } finally {
      setPending("");
    }
  }

  async function linkProvider(provider: "github" | "google") {
    setPending(`link-${provider}`);
    setLoginMessage("");
    setLoginError("");
    try {
      const result = await authClient.linkSocial({
        provider,
        callbackURL: "/dashboard/account",
        errorCallbackURL: "/dashboard/account?linkError=1",
      });
      if (result.error) {
        setLoginError(
          result.error.message || `Could not link ${provider === "github" ? "GitHub" : "Google"}.`,
        );
        setPending("");
      }
    } catch {
      setLoginError("Could not start the connection. Check your connection and try again.");
      setPending("");
    }
  }

  async function unlinkAccount(accountId: string) {
    setPending(`unlink-${accountId}`);
    setLoginMessage("");
    setLoginError("");
    try {
      const result = await authClient.unlinkAccount({ accountId });
      if (result.error) {
        setLoginError(result.error.message || "Could not unlink this account.");
        return;
      }
      setLoginMessage("The login has been disconnected.");
      router.refresh();
    } catch {
      setLoginError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  async function signOutOtherSessions() {
    setPending("sessions");
    setSessionMessage("");
    setSessionError("");
    try {
      const result = await authClient.revokeOtherSessions();
      if (result.error) {
        setSessionError(result.error.message || "Could not sign out other sessions.");
        return;
      }
      setSessionMessage("Other sessions have been signed out.");
      router.refresh();
    } catch {
      setSessionError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("delete");
    setDeleteError("");
    try {
      const result = await authClient.deleteUser({});
      if (result.error) {
        setDeleteError(
          result.error.message || "Could not delete your account. Sign in again and try once more.",
        );
        return;
      }
      setGoodbye(true);
      window.setTimeout(() => window.location.assign("/"), 1800);
    } catch {
      setDeleteError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?";

  return (
    <>
      <div className="account-layout">
        <section className="dashboard-card account-section">
          <div className="account-section-header">
            <h2>Profile</h2>
            <p>Your name appears in your dashboard. Your email address is used to sign in.</p>
          </div>
          <form className="account-profile-form" onSubmit={saveProfile}>
            <div className="account-name-row">
              <span
                className="account-avatar"
                role="img"
                aria-label={`Avatar initials: ${initials}`}
              >
                {initials}
              </span>
              <div className="dashboard-field">
                <label htmlFor="account-name">Name</label>
                <input
                  id="account-name"
                  className="dashboard-input"
                  autoComplete="name"
                  maxLength={100}
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
            </div>
            <div className="dashboard-field">
              <label htmlFor="account-email">Email</label>
              <input
                id="account-email"
                className="dashboard-input account-readonly"
                type="email"
                value={user.email}
                readOnly
              />
            </div>
            {profileError && (
              <p className="dashboard-error" role="alert">
                {profileError}
              </p>
            )}
            <div className="account-form-actions">
              <button
                className="dashboard-button"
                type="submit"
                disabled={pending === "profile" || !name.trim()}
              >
                {pending === "profile" ? "Saving…" : "Save profile"}
              </button>
              {profileMessage && (
                <p className="account-status" role="status">
                  {profileMessage}
                </p>
              )}
            </div>
          </form>
        </section>

        <section className="dashboard-card account-section">
          <div className="account-section-header">
            <h2>Password</h2>
            <p>
              {credentialAccount
                ? "Choose a new password for your Revtrail account."
                : "Add an email and password login alongside your connected accounts."}
            </p>
          </div>
          <form
            className="account-password-form"
            onSubmit={credentialAccount ? changePassword : setPassword}
          >
            {credentialAccount && (
              <div className="dashboard-field">
                <label htmlFor="current-password">Current password</label>
                <input
                  id="current-password"
                  className="dashboard-input"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
              </div>
            )}
            <div className="dashboard-field">
              <label htmlFor="new-password">
                {credentialAccount ? "New password" : "Password"}
              </label>
              <input
                id="new-password"
                className="dashboard-input"
                type="password"
                autoComplete={credentialAccount ? "new-password" : "new-password"}
                minLength={8}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
              <p className="dashboard-help">Use at least 8 characters.</p>
            </div>
            <div className="dashboard-field">
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                className="dashboard-input"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>
            {credentialAccount && (
              <label className="account-checkbox">
                <input
                  type="checkbox"
                  checked={revokeOnPasswordChange}
                  onChange={(event) => setRevokeOnPasswordChange(event.target.checked)}
                />
                Sign out other sessions after changing my password
              </label>
            )}
            {passwordError && (
              <p className="dashboard-error" role="alert">
                {passwordError}
              </p>
            )}
            <div className="account-form-actions">
              <button
                className="dashboard-button"
                type="submit"
                disabled={pending === "password" || pending === "set-password"}
              >
                {pending === (credentialAccount ? "password" : "set-password")
                  ? credentialAccount
                    ? "Changing…"
                    : "Setting…"
                  : credentialAccount
                    ? "Change password"
                    : "Set password"}
              </button>
              {passwordMessage && (
                <p className="account-status" role="status">
                  {passwordMessage}
                </p>
              )}
            </div>
          </form>
        </section>

        <section className="dashboard-card account-section">
          <div className="account-section-header">
            <h2>Connected logins</h2>
            <p>Use GitHub or Google to sign in to Revtrail.</p>
          </div>
          <div className="account-login-list">
            {(["github", "google"] as const).map((provider) => {
              const linked = socialAccounts.find((account) => account.providerId === provider);
              const providerName = provider === "github" ? "GitHub" : "Google";
              const mayUnlink = linked ? canUnlinkAccount(linked.id, allAccounts) : false;
              return (
                <div className="account-login-row" key={provider}>
                  <div className="account-login-main">
                    <strong>{providerName}</strong>
                    <span>{linked ? "Connected" : "Not connected"}</span>
                  </div>
                  <div className="account-login-actions">
                    {linked ? (
                      <>
                        {!mayUnlink && (
                          <span className="account-login-hint">
                            Keep at least one sign-in method connected.
                          </span>
                        )}
                        <button
                          className="dashboard-button dashboard-button-secondary"
                          type="button"
                          disabled={!mayUnlink || pending === `unlink-${linked.id}`}
                          onClick={() => unlinkAccount(linked.id)}
                        >
                          {pending === `unlink-${linked.id}` ? "Disconnecting…" : "Unlink"}
                        </button>
                      </>
                    ) : (
                      <button
                        className="dashboard-button dashboard-button-secondary"
                        type="button"
                        disabled={pending === `link-${provider}`}
                        onClick={() => linkProvider(provider)}
                      >
                        {pending === `link-${provider}` ? "Connecting…" : "Link"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {loginError && (
            <p className="dashboard-error" role="alert">
              {loginError}
            </p>
          )}
          {loginMessage && (
            <p className="account-status" role="status">
              {loginMessage}
            </p>
          )}
        </section>

        <section className="dashboard-card account-section">
          <div className="account-section-header">
            <h2>Sessions</h2>
            <p>Devices currently signed in to your account. Network addresses are not shown.</p>
          </div>
          <div className="account-sessions">
            {sessions.map((session) => (
              <div className="account-session" key={session.id}>
                <div className="account-session-info">
                  <strong>{getSessionAgentLabel(session.userAgent)}</strong>
                  <span>Started {session.createdAt}</span>
                </div>
                {session.isCurrent && <span className="account-current-badge">This device</span>}
              </div>
            ))}
            {sessions.length === 0 && (
              <p className="dashboard-help">No active sessions were found.</p>
            )}
            <div className="account-session-actions">
              <button
                className="dashboard-button dashboard-button-secondary"
                type="button"
                disabled={pending === "sessions" || sessions.length < 2}
                onClick={signOutOtherSessions}
              >
                {pending === "sessions" ? "Signing out…" : "Sign out of all other sessions"}
              </button>
            </div>
          </div>
          {sessionError && (
            <p className="dashboard-error" role="alert">
              {sessionError}
            </p>
          )}
          {sessionMessage && (
            <p className="account-status" role="status">
              {sessionMessage}
            </p>
          )}
        </section>

        <section className="dashboard-card account-section account-danger">
          <div className="account-section-header">
            <h2>Danger zone</h2>
            <p>
              Delete your account, every site you own, and all of their analytics data. This cannot
              be undone.
            </p>
          </div>
          <form className="account-delete-form" onSubmit={deleteAccount}>
            <p className="dashboard-help">
              Type <strong>delete my account</strong> to confirm.
            </p>
            <div className="account-delete-row">
              <div className="dashboard-field">
                <label htmlFor="delete-account-confirmation">Confirm account deletion</label>
                <input
                  id="delete-account-confirmation"
                  className="dashboard-input"
                  autoComplete="off"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </div>
              <button
                className="dashboard-button dashboard-button-danger"
                type="submit"
                disabled={pending === "delete" || confirmation !== "delete my account"}
              >
                {pending === "delete" ? "Deleting…" : "Delete account"}
              </button>
            </div>
            {deleteError && (
              <p className="dashboard-error" role="alert">
                {deleteError}
              </p>
            )}
          </form>
        </section>
      </div>
      {goodbye && (
        <p className="account-goodbye" role="status">
          <strong>Your account has been deleted. Goodbye.</strong>
          <span>Taking you back to Revtrail…</span>
        </p>
      )}
    </>
  );
}
