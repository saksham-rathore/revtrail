"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, useToast } from "@/components/dashboard/ui";
import type { PlanId } from "@/lib/plans";
import styles from "./billing.module.css";

export function BillingControls({
  action,
  label,
  plan,
  disabled = false,
  variant = "primary",
  block = false,
}: {
  action: "checkout" | "change" | "portal";
  label: string;
  plan?: PlanId;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  block?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (disabled || pending) return;
    setPending(true);
    setError("");
    try {
      const endpoint =
        action === "portal"
          ? "/api/billing/portal"
          : action === "change"
            ? "/api/billing/change-plan"
            : "/api/billing/checkout";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        ...(plan ? { body: JSON.stringify({ plan }) } : {}),
      });
      const result = (await response.json().catch(() => ({}))) as {
        url?: string;
        scheduled?: boolean;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error || "Billing request failed. Try again.");
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      toast(
        result.scheduled
          ? "Plan change scheduled for your next billing date."
          : "Your plan change was submitted.",
      );
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Billing request failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.controlWrap}>
      <Button
        variant={variant}
        block={block}
        onClick={submit}
        disabled={disabled}
        loading={pending}
      >
        {pending ? "Please wait…" : label}
      </Button>
      {error && (
        <span className={styles.controlError} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
