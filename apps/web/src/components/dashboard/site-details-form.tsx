"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useMemo, useState } from "react";
import {
  Button,
  Field,
  Form,
  Input,
  LockIcon,
  Notice,
  Section,
  useToast,
} from "@/components/dashboard/ui";
import styles from "./site-details-form.module.css";

type Site = { id: string; name: string; domain: string; timezone: string };

function isValidTimezone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function SiteDetailsForm({ site, index = 2 }: { site: Site; index?: number }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(site.name);
  const [timezone, setTimezone] = useState(site.timezone);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  const timezones = useMemo(() => {
    try {
      return Intl.supportedValuesOf("timeZone");
    } catch {
      return [];
    }
  }, []);
  const timezoneError =
    touched && timezone.trim() && !isValidTimezone(timezone.trim())
      ? "Use an IANA timezone such as America/Los_Angeles or Europe/Paris."
      : "";
  const dirty = name.trim() !== site.name || timezone.trim() !== site.timezone;
  const canSave = dirty && name.trim().length > 0 && isValidTimezone(timezone.trim());

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/sites/${site.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), timezone: timezone.trim() }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Could not save your changes.");
        return;
      }
      toast("Site details saved");
      router.refresh();
    } catch {
      setError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form onSubmit={submit} id="site-details-form">
      <Section
        id="details"
        index={index}
        title="Site details"
        description="Update the name and reporting timezone used in your dashboard."
        foot={
          <>
            <span>{dirty ? "You have unsaved changes." : "Everything is up to date."}</span>
            <Button type="submit" loading={saving} disabled={!canSave}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      >
        <div className={styles.grid}>
          <Field label="Site name" htmlFor="settings-name">
            <Input
              id="settings-name"
              maxLength={80}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field label="Domain" help="To track a different domain, create a new site.">
            <div className={styles.domain}>
              <LockIcon />
              <strong>{site.domain}</strong>
            </div>
          </Field>
          <Field
            label="Reporting timezone"
            htmlFor="settings-timezone"
            error={timezoneError}
            help="Dates and comparisons follow this timezone."
          >
            <Input
              id="settings-timezone"
              list="settings-timezones"
              maxLength={100}
              required
              invalid={Boolean(timezoneError)}
              value={timezone}
              onBlur={() => setTouched(true)}
              onChange={(event) => setTimezone(event.target.value)}
            />
            <datalist id="settings-timezones">
              {timezones.map((zone) => (
                <option key={zone} value={zone} />
              ))}
            </datalist>
          </Field>
        </div>
        {error && (
          <div className={styles.error}>
            <Notice tone="danger">{error}</Notice>
          </div>
        )}
      </Section>
    </Form>
  );
}
