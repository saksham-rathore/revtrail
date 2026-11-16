"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import styles from "@/components/auth/auth.module.css";
import { AuthField, FormError, PasswordInput, SubmitButton } from "@/components/auth/auth-fields";
import { AuthPage } from "@/components/auth-page";
import { authClient } from "@/lib/auth-client";

type ResetPasswordFormProps = {
  token?: string | undefined;
  invalidToken?: boolean;
};

export function ResetPasswordForm({ token, invalidToken = false }: ResetPasswordFormProps) {
  const [error, setError] = useState<string | null>(
    invalidToken || !token ? "This reset link is invalid or has expired." : null,
  );
  const [isComplete, setIsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setError("This reset link is invalid or has expired.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirmation") ?? "");
    if (password !== confirmation) {
      setError("The passwords don’t match.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) {
        if (result.error.code === "INVALID_TOKEN") {
          setError("This reset link is invalid or has expired.");
        } else {
          setError("We couldn’t reset your password. Try again shortly.");
        }
      } else {
        setIsComplete(true);
      }
    } catch {
      setError("We couldn’t reset your password. Try again shortly.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isComplete) {
    return (
      <AuthPage
        icon="check"
        title="Password updated"
        description="Your Revtrail password has been changed."
      >
        <Link href="/login" className={`${styles.button} ${styles.primary}`}>
          Go to sign in
        </Link>
      </AuthPage>
    );
  }

  if (!token || invalidToken) {
    return (
      <AuthPage
        icon="alert"
        title="Reset link expired"
        description="Request a new reset link to choose a password."
        footer={<Link href="/login">Back to sign in</Link>}
      >
        {error && <FormError>{error}</FormError>}
        <Link href="/forgot-password" className={`${styles.button} ${styles.primary}`}>
          Request a new link
        </Link>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Choose a new password"
      description="Use at least 8 characters for your new password."
    >
      <form className={styles.form} onSubmit={handleSubmit}>
        <AuthField label="New password">
          {({ id }) => (
            <PasswordInput
              id={id}
              name="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          )}
        </AuthField>
        <AuthField label="Confirm new password">
          {({ id }) => (
            <PasswordInput
              id={id}
              name="confirmation"
              autoComplete="new-password"
              minLength={8}
              required
            />
          )}
        </AuthField>
        {error && <FormError>{error}</FormError>}
        <SubmitButton pending={isSubmitting} pendingLabel="Updating password…">
          Update password
        </SubmitButton>
      </form>
    </AuthPage>
  );
}
