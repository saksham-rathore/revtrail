"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, type FormEvent, useEffect, useState } from "react";
import {
  Button,
  Field,
  Form,
  Input,
  Notice,
  ThemeToggle,
  TrailMark,
} from "@/components/dashboard/ui";
import styles from "./site-onboarding.module.css";

const steps = ["Add your site", "Install the tracker", "See your data"];

export function SiteOnboarding({ isAdditional = false }: { isAdditional?: boolean }) {
  const router = useRouter();
  const [timezone, setTimezone] = useState("UTC");
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [domainTouched, setDomainTouched] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (browserTimezone) setTimezone(browserTimezone);
  }, []);

  const domainError =
    domainTouched && /\s/.test(domain.trim()) ? "A domain can’t contain spaces." : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (/\s/.test(domain.trim())) {
      setDomainTouched(true);
      return;
    }
    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, domain, timezone }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "We couldn't add that site. Check the details and try again.");
        return;
      }
      router.push(`/dashboard/${result.site.id}/settings?welcome=1`);
      router.refresh();
    } catch {
      setError("We couldn't reach Revtrail. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.screen}>
      <header className={styles.topbar}>
        <Link href="/dashboard" className={styles.brand}>
          <TrailMark />
          <span>Revtrail</span>
        </Link>
        <span className={styles.theme}>
          <ThemeToggle />
        </span>
      </header>
      <main className={styles.wrap}>
        <ol className={styles.steps} aria-label="Setup progress">
          {steps.map((label, index) => (
            <li
              key={label}
              data-state={index === 0 ? "current" : "todo"}
              aria-current={index === 0 ? "step" : undefined}
              style={{ "--i": index } as CSSProperties}
            >
              <span className={styles.stepDot}>{index + 1}</span>
              <span className={styles.stepLabel}>{label}</span>
            </li>
          ))}
        </ol>

        <section className={styles.card} style={{ "--i": 3 } as CSSProperties}>
          <div className={styles.inner}>
            <div className={styles.heading}>
              <span className={styles.mark} aria-hidden="true">
                <TrailMark />
              </span>
              <h1>{isAdditional ? "Add another website" : "Add your website"}</h1>
              <p>
                Start with your site details. We’ll help you add the lightweight tracker in the next
                step.
              </p>
            </div>

            <Form onSubmit={submit}>
              <Field label="Site name" htmlFor="site-name">
                <Input
                  id="site-name"
                  autoComplete="organization"
                  maxLength={80}
                  placeholder="Acme"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <Field
                label="Website domain"
                htmlFor="site-domain"
                error={domainError}
                help="Use your public website address. We’ll remove paths and www automatically."
              >
                <Input
                  id="site-domain"
                  autoComplete="url"
                  inputMode="url"
                  maxLength={300}
                  placeholder="example.com"
                  required
                  invalid={Boolean(domainError)}
                  value={domain}
                  onBlur={() => setDomainTouched(true)}
                  onChange={(event) => setDomain(event.target.value)}
                />
              </Field>
              <Field
                label="Reporting timezone"
                htmlFor="site-timezone"
                help="Dates and comparisons follow this timezone. You can change it later."
              >
                <Input
                  id="site-timezone"
                  autoComplete="off"
                  maxLength={100}
                  placeholder="America/New_York"
                  required
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                />
              </Field>
              {error && <Notice tone="danger">{error}</Notice>}
              <Button type="submit" block loading={saving}>
                {saving ? "Adding site…" : "Continue to install"}
              </Button>
            </Form>
          </div>
        </section>
        <p className={styles.fine} style={{ "--i": 4 } as CSSProperties}>
          Cookieless and lightweight. You can change these details later in Settings.
        </p>
      </main>
    </div>
  );
}
