"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import styles from "@/components/auth/auth.module.css";
import {
  AuthField,
  Divider,
  FormError,
  PasswordInput,
  SubmitButton,
  TextInput,
} from "@/components/auth/auth-fields";
import { AuthPage } from "@/components/auth-page";
import { OAuthButtons } from "@/components/oauth-buttons";
import { authClient } from "@/lib/auth-client";
import type { OAuthProvider } from "@/lib/env";

export function SignupForm({
  providers,
  authEmailEnabled,
}: {
  providers: OAuthProvider[];
  authEmailEnabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
        callbackURL: "/dashboard",
      });
      if (result.error) {
        if (result.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
          setError("An account with that email already exists. Sign in instead.");
        } else if (result.error.status === 429) {
          setError("Too many sign-up attempts. Wait a minute and try again.");
        } else {
          setError("We couldn’t create your account. Check your details and try again.");
        }
      } else if (authEmailEnabled) {
        setIsComplete(true);
      } else {
        window.location.assign("/dashboard");
      }
    } catch {
      setError("We couldn’t create your account. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isComplete) {
    return (
      <AuthPage
        icon="mail"
        title="Check your email"
        description="We sent you a verification link. Open it to verify your address and finish creating your account."
        footer={<Link href="/login">Back to sign in</Link>}
      >
        <p className={styles.description}>Once verified, you can continue to your dashboard.</p>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Create your account"
      description="A few details to get started with Revtrail."
      footer={
        <>
          Already have an account? <Link href="/login">Sign in</Link>
        </>
      }
    >
      {providers.length > 0 && (
        <>
          <OAuthButtons providers={providers} />
          <Divider>or sign up with email</Divider>
        </>
      )}
      <form className={styles.form} onSubmit={handleSubmit}>
        <AuthField label="Name">
          {({ id }) => <TextInput id={id} name="name" autoComplete="name" required />}
        </AuthField>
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
        <AuthField label="Password" hint="Use at least 8 characters.">
          {({ id, describedBy }) => (
            <PasswordInput
              id={id}
              name="password"
              autoComplete="new-password"
              minLength={8}
              required
              aria-describedby={describedBy}
            />
          )}
        </AuthField>
        {error && <FormError>{error}</FormError>}
        <SubmitButton pending={isSubmitting} pendingLabel="Creating account…">
          Create account
        </SubmitButton>
      </form>
    </AuthPage>
  );
}
