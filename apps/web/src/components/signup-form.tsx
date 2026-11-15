"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { AuthPage } from "@/components/auth-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function SignupForm() {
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
      } else {
        setIsComplete(true);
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
        title="Check your email"
        description="We sent you a verification link. Open it to verify your address and finish creating your account."
      >
        <p className="text-sm text-muted-foreground">
          Once verified, you can continue to your dashboard.
        </p>
        <p className="text-sm">
          <Link href="/login" className="font-medium underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      </AuthPage>
    );
  }

  return (
    <AuthPage title="Create your account" description="A few details to get started with Revtrail.">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" autoComplete="name" required />
        </div>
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
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <p className="text-xs text-muted-foreground">Use at least 8 characters.</p>
        </div>
        {error && (
          <p className="text-sm leading-5 text-red-700" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthPage>
  );
}
