"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import styles from "@/components/auth/auth.module.css";
import {
  AuthField,
  Divider,
  FormError,
  FormNotice,
  PasswordInput,
  SecondaryButton,
  Spinner,
  SubmitButton,
  TextInput,
} from "@/components/auth/auth-fields";
import { AuthPage } from "@/components/auth-page";
import { OAuthButtons } from "@/components/oauth-buttons";
import { authClient } from "@/lib/auth-client";
import type { OAuthProvider } from "@/lib/env";

export function LoginForm({
  providers,
  authEmailEnabled,
}: {
  providers: OAuthProvider[];
  authEmailEnabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    setError(null);
    setNotice(null);
    setVerificationEmail(null);
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email({ email, password, callbackURL: "/dashboard" });
      if (result.error) {
        const authError = result.error;
        if (authError.code === "EMAIL_NOT_VERIFIED") {
          setError("Verify your email address before signing in.");
          setVerificationEmail(email);
        } else if (authError.code === "INVALID_EMAIL_OR_PASSWORD") {
          setError("That email and password don’t match. Try again.");
        } else if (authError.status === 429) {
          setError("Too many sign-in attempts. Wait a minute and try again.");
        } else {
          setError("We couldn’t sign you in. Check your details and try again.");
        }
      }
    } catch {
      setError("We couldn’t sign you in. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function resendVerification() {
    if (!verificationEmail) return;

    setIsResending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await authClient.sendVerificationEmail({
        email: verificationEmail,
        callbackURL: "/dashboard",
      });
      if (result.error) {
        setError("We couldn’t resend the verification email. Try again shortly.");
      } else {
        setVerificationEmail(null);
        setNotice("Verification email sent. Check your inbox.");
      }
    } catch {
      setError("We couldn’t resend the verification email. Try again shortly.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <AuthPage
      title="Welcome back"
      description="Sign in to see which links bring paying customers."
      footer={
        <>
          New to Revtrail? <Link href="/signup">Create an account</Link>
        </>
      }
    >
      {providers.length > 0 && (
        <>
          <OAuthButtons providers={providers} />
          <Divider>or continue with email</Divider>
        </>
      )}
      <form className={styles.form} onSubmit={handleSubmit}>
        <AuthField label="Email">
          {({ id }) => (
            <TextInput
              id={id}
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              aria-invalid={error ? true : undefined}
            />
          )}
        </AuthField>
        <AuthField
          label="Password"
          action={
            authEmailEnabled ? (
              <Link href="/forgot-password" className={styles.inlineLink}>
                Forgot password?
              </Link>
            ) : null
          }
        >
          {({ id }) => (
            <PasswordInput
              id={id}
              name="password"
              autoComplete="current-password"
              required
              aria-invalid={error ? true : undefined}
            />
          )}
        </AuthField>

        {error && <FormError>{error}</FormError>}
        {notice && <FormNotice>{notice}</FormNotice>}
        {verificationEmail && (
          <SecondaryButton onClick={resendVerification} disabled={isResending}>
            {isResending ? (
              <>
                <Spinner />
                Sending…
              </>
            ) : (
              "Resend verification email"
            )}
          </SecondaryButton>
        )}

        <SubmitButton pending={isSubmitting} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
    </AuthPage>
  );
}
