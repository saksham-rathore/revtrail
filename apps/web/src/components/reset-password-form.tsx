"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { AuthPage } from "@/components/auth-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
      <AuthPage title="Password updated" description="Your Revtrail password has been changed.">
        <Button asChild className="w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </AuthPage>
    );
  }

  if (!token || invalidToken) {
    return (
      <AuthPage
        title="Reset link expired"
        description="Request a new reset link to choose a password."
      >
        <div className="space-y-4">
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
          <Button asChild className="w-full">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      </AuthPage>
    );
  }

  return (
    <AuthPage
      title="Choose a new password"
      description="Use at least 8 characters for your new password."
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmation">Confirm new password</Label>
          <Input
            id="confirmation"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        {error && (
          <p className="text-sm leading-5 text-red-700" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Updating password…" : "Update password"}
        </Button>
      </form>
    </AuthPage>
  );
}
