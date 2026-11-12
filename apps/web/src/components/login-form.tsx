"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthPage } from "@/components/auth-page";
import { OAuthButtons } from "@/components/oauth-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function LoginForm() {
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
    <AuthPage title="Sign in to Revtrail" description="Use your email and password to continue.">
      <div className="space-y-5">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <p className="text-sm leading-5 text-red-700" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="text-sm leading-5 text-muted-foreground" role="status">
              {notice}
            </p>
          )}
          {verificationEmail && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={resendVerification}
              disabled={isResending}
            >
              {isResending ? "Sending…" : "Resend verification email"}
            </Button>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <div className="relative flex items-center">
          <div className="h-px w-full bg-border" />
          <span className="absolute left-1/2 -translate-x-1/2 bg-card px-3 text-xs text-muted-foreground">
            or continue with
          </span>
        </div>
        <OAuthButtons />
        <p className="text-center text-sm text-muted-foreground">
          New to Revtrail?{" "}
          <Link
            href="/signup"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthPage>
  );
}
