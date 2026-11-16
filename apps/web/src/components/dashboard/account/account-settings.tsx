"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { setAccountPassword } from "@/app/dashboard/account/actions";
import {
  Avatar,
  Badge,
  Button,
  CheckRow,
  DeviceIcon,
  Field,
  Form,
  GithubIcon,
  GoogleIcon,
  IconTile,
  Inner,
  Input,
  Notice,
  Row,
  Rows,
  Section,
  SettingsStack,
  ThemeToggle,
  useToast,
} from "@/components/dashboard/ui";
import { useTheme } from "@/components/theme";
import { authClient } from "@/lib/auth-client";
import { type AccountLink, canUnlinkAccount, getSessionAgentLabel } from "./account-helpers";
import styles from "./account-settings.module.css";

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
  const toast = useToast();
  const { mode } = useTheme();
  const [name, setName] = useState(user.name);
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [revokeOnPasswordChange, setRevokeOnPasswordChange] = useState(false);
  const [sessionError, setSessionError] = useState("");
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
    setProfileError("");
    try {
      const result = await authClient.updateUser({ name: name.trim() });
      if (result.error) {
        setProfileError(result.error.message || "Could not save your profile.");
        return;
      }
      toast("Your profile has been saved.");
      router.refresh();
    } catch {
      setProfileError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      toast("Your password has been changed.");
      router.refresh();
    } catch {
      setPasswordError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  async function setPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      toast("Your password is ready. You can now sign in with email and password.");
      router.refresh();
    } catch {
      setPasswordError("Could not set your password. Refresh the page and try again.");
    } finally {
      setPending("");
    }
  }

  async function linkProvider(provider: "github" | "google") {
    setPending(`link-${provider}`);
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
    setLoginError("");
    try {
      const result = await authClient.unlinkAccount({ accountId });
      if (result.error) {
        setLoginError(result.error.message || "Could not unlink this account.");
        return;
      }
      toast("The login has been disconnected.");
      router.refresh();
    } catch {
      setLoginError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  async function signOutOtherSessions() {
    setPending("sessions");
    setSessionError("");
    try {
      const result = await authClient.revokeOtherSessions();
      if (result.error) {
        setSessionError(result.error.message || "Could not sign out other sessions.");
        return;
      }
      toast("Other sessions have been signed out.");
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

  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const tooShort = newPassword.length > 0 && newPassword.length < 8;
  const passwordBusy = pending === "password" || pending === "set-password";
  const passwordReady =
    newPassword.length >= 8 &&
    newPassword === confirmPassword &&
    (!credentialAccount || currentPassword.length > 0);
  const profileDirty = name.trim() !== user.name && name.trim().length > 0;
  const modeLabel = mode === "system" ? "System" : mode === "light" ? "Light" : "Dark";

  return (
    <>
      <SettingsStack>
        <Form onSubmit={saveProfile}>
          <Section
            index={0}
            title="Profile"
            description="Your name appears in your dashboard. Your email address is used to sign in."
            foot={
              <>
                <span>
                  {profileDirty ? "You have unsaved changes." : "Your profile is up to date."}
                </span>
                <Button type="submit" loading={pending === "profile"} disabled={!profileDirty}>
                  {pending === "profile" ? "Saving…" : "Save profile"}
                </Button>
              </>
            }
          >
            <div className={styles.profile}>
              <Avatar label={`Avatar initials: ${initials}`}>{initials}</Avatar>
              <div className={styles.profileFields}>
                <Field label="Name" htmlFor="account-name">
                  <Input
                    id="account-name"
                    autoComplete="name"
                    maxLength={100}
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <Field label="Email" htmlFor="account-email">
                  <Input id="account-email" type="email" value={user.email} readOnly />
                </Field>
              </div>
            </div>
            {profileError && (
              <div className={styles.notice}>
                <Notice tone="danger">{profileError}</Notice>
              </div>
            )}
          </Section>
        </Form>

        <Section
          index={1}
          title="Appearance"
          description="Choose how Revtrail looks on this device."
        >
          <div className={styles.appearance}>
            <div>
              <strong>Theme</strong>
              <span>System follows your device. Currently using {modeLabel.toLowerCase()}.</span>
            </div>
            <ThemeToggle />
          </div>
        </Section>

        <Form onSubmit={credentialAccount ? changePassword : setPassword}>
          <Section
            index={2}
            title="Password"
            description={
              credentialAccount
                ? "Choose a new password for your Revtrail account."
                : "Add an email and password login alongside your connected accounts."
            }
            foot={
              <>
                <span>Use at least 8 characters.</span>
                <Button type="submit" loading={passwordBusy} disabled={!passwordReady}>
                  {passwordBusy
                    ? credentialAccount
                      ? "Changing…"
                      : "Setting…"
                    : credentialAccount
                      ? "Change password"
                      : "Set password"}
                </Button>
              </>
            }
          >
            <div className={styles.passwordGrid}>
              {credentialAccount && (
                <Field label="Current password" htmlFor="current-password">
                  <Input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </Field>
              )}
              <Field
                label={credentialAccount ? "New password" : "Password"}
                htmlFor="new-password"
                error={tooShort ? "Use at least 8 characters." : ""}
              >
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  invalid={tooShort}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
              </Field>
              <Field
                label="Confirm password"
                htmlFor="confirm-password"
                error={mismatch ? "The new passwords do not match." : ""}
              >
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  invalid={mismatch}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </Field>
              {credentialAccount && (
                <CheckRow
                  type="checkbox"
                  checked={revokeOnPasswordChange}
                  onChange={(event) => setRevokeOnPasswordChange(event.target.checked)}
                >
                  Sign out other sessions after changing my password
                </CheckRow>
              )}
            </div>
            {passwordError && (
              <div className={styles.notice}>
                <Notice tone="danger">{passwordError}</Notice>
              </div>
            )}
          </Section>
        </Form>

        <Section
          index={3}
          title="Connected logins"
          description="Use GitHub or Google to sign in to Revtrail."
        >
          <Rows>
            {(["github", "google"] as const).map((provider) => {
              const linked = socialAccounts.find((account) => account.providerId === provider);
              const providerName = provider === "github" ? "GitHub" : "Google";
              const mayUnlink = linked ? canUnlinkAccount(linked.id, allAccounts) : false;
              return (
                <Row
                  key={provider}
                  lead={
                    <IconTile>{provider === "github" ? <GithubIcon /> : <GoogleIcon />}</IconTile>
                  }
                  title={providerName}
                  meta={
                    linked
                      ? mayUnlink
                        ? "Connected"
                        : "Connected · keep at least one sign-in method"
                      : "Not connected"
                  }
                  actions={
                    linked ? (
                      <Button
                        variant="secondary"
                        small
                        disabled={!mayUnlink}
                        loading={pending === `unlink-${linked.id}`}
                        onClick={() => unlinkAccount(linked.id)}
                      >
                        {pending === `unlink-${linked.id}` ? "Disconnecting…" : "Unlink"}
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        small
                        loading={pending === `link-${provider}`}
                        onClick={() => linkProvider(provider)}
                      >
                        {pending === `link-${provider}` ? "Connecting…" : "Link"}
                      </Button>
                    )
                  }
                />
              );
            })}
          </Rows>
          {loginError && (
            <div className={styles.noticeBelow}>
              <Notice tone="danger">{loginError}</Notice>
            </div>
          )}
        </Section>

        <Section
          index={4}
          title="Sessions"
          description="Devices currently signed in to your account. Network addresses are not shown."
          plain
          foot={
            <>
              <span>Signing out other sessions keeps this device signed in.</span>
              <Button
                variant="secondary"
                small
                loading={pending === "sessions"}
                disabled={sessions.length < 2}
                onClick={signOutOtherSessions}
              >
                {pending === "sessions" ? "Signing out…" : "Sign out of all other sessions"}
              </Button>
            </>
          }
        >
          <Inner>
            <Rows>
              {sessions.map((session) => (
                <Row
                  key={session.id}
                  lead={
                    <IconTile>
                      <DeviceIcon />
                    </IconTile>
                  }
                  title={getSessionAgentLabel(session.userAgent)}
                  meta={`Started ${session.createdAt}`}
                  actions={session.isCurrent ? <Badge tone="success">This device</Badge> : null}
                />
              ))}
              {sessions.length === 0 && (
                <p className={styles.empty}>No active sessions were found.</p>
              )}
            </Rows>
            {sessionError && (
              <div className={styles.noticeBelow}>
                <Notice tone="danger">{sessionError}</Notice>
              </div>
            )}
          </Inner>
        </Section>

        <Form onSubmit={deleteAccount}>
          <Section
            index={5}
            tone="danger"
            title="Danger zone"
            description="Delete your account, every site you own, and all of their analytics data. This cannot be undone."
          >
            <div className={styles.deleteRow}>
              <Field
                label="Confirm account deletion"
                htmlFor="delete-account-confirmation"
                help={
                  <>
                    Type <strong>delete my account</strong> to confirm.
                  </>
                }
              >
                <Input
                  id="delete-account-confirmation"
                  autoComplete="off"
                  placeholder="delete my account"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </Field>
              <Button
                type="submit"
                variant="danger"
                loading={pending === "delete"}
                disabled={confirmation !== "delete my account"}
              >
                {pending === "delete" ? "Deleting…" : "Delete account"}
              </Button>
            </div>
            {deleteError && (
              <div className={styles.noticeBelow}>
                <Notice tone="danger">{deleteError}</Notice>
              </div>
            )}
          </Section>
        </Form>
      </SettingsStack>
      {goodbye && (
        <div className={styles.goodbye} role="status">
          <div>
            <strong>Your account has been deleted. Goodbye.</strong>
            <span>Taking you back to Revtrail…</span>
          </div>
        </div>
      )}
    </>
  );
}
