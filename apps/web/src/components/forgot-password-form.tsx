"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import styles from "@/components/auth/auth.module.css";
import { AuthField, FormError, SubmitButton, TextInput } from "@/components/auth/auth-fields";
import { AuthPage } from "@/components/auth-page";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (result.error) {
        setError("We couldn’t process that request. Try again shortly.");
      } else {
        setIsComplete(true);
      }
    } catch {
      setError("We couldn’t process that request. Try again shortly.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isComplete) {
    return (
      <AuthPage
        icon="mail"
        title="Check your email"
        description="If an account exists for that address, we sent a password reset link."
        footer={<Link href="/login">Back to sign in</Link>}
      >
        <p className={styles.description}>The link expires after a short while, so use it soon.</p>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Reset your password"
      description="Enter the email address on your account and we’ll send you a reset link."
      footer={
        <>
          Remember your password? <Link href="/login">Sign in</Link>
        </>
      }
    >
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
            />
          )}
        </AuthField>
        {error && <FormError>{error}</FormError>}
        <SubmitButton pending={isSubmitting} pendingLabel="Sending…">
          Send reset link
        </SubmitButton>
      </form>
    </AuthPage>
  );
}
