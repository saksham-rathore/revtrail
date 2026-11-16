"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button, Field, Form, Input, Notice, Section } from "@/components/dashboard/ui";
import styles from "./delete-site-form.module.css";

type Site = { id: string; domain: string };

export function DeleteSiteForm({ site, index = 3 }: { site: Site; index?: number }) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/sites/${site.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: confirmation }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Could not delete this site.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach Revtrail. Check your connection and try again.");
    } finally {
      setDeleting(false);
    }
  }

  const matches = confirmation === site.domain;
  return (
    <Form onSubmit={submit}>
      <Section
        id="danger"
        index={index}
        tone="danger"
        title="Danger zone"
        description="Delete this site and its analytics data. This action can’t be undone."
      >
        <div className={styles.row}>
          <Field
            label="Confirm domain"
            htmlFor="delete-domain"
            help={
              <>
                Type <strong>{site.domain}</strong> to confirm. All analytics data for this site
                will be deleted.
              </>
            }
          >
            <Input
              id="delete-domain"
              autoComplete="off"
              placeholder={site.domain}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </Field>
          <Button type="submit" variant="danger" loading={deleting} disabled={!matches}>
            {deleting ? "Deleting…" : "Delete site"}
          </Button>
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
