"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import type { ApiKeyActionState } from "@/app/dashboard/account/api-keys/actions";
import { createApiKeyAction, revokeApiKeyAction } from "@/app/dashboard/account/api-keys/actions";
import {
  Badge,
  Button,
  CodeTabs,
  CopyField,
  Field,
  Form,
  IconTile,
  Inner,
  Input,
  KeyIcon,
  Notice,
  Row,
  Rows,
  Section,
  Select,
  SettingsStack,
  useToast,
} from "@/components/dashboard/ui";
import styles from "./api-keys-view.module.css";

type SiteOption = { id: string; name: string; domain: string };
type ApiKeyItem = {
  id: string;
  name: string;
  prefix: string;
  scope: "read" | "write";
  siteIds: string[] | null;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  sites: SiteOption[];
  siteScope: string;
};

const initialState: ApiKeyActionState = { error: null, created: null };

export function ApiKeysView({
  keys,
  sites,
  appUrl,
}: {
  keys: ApiKeyItem[];
  sites: SiteOption[];
  appUrl: string;
}) {
  const [state, createAction, creating] = useActionState(createApiKeyAction, initialState);
  const [siteMode, setSiteMode] = useState<"all" | "selected">("all");
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [revokeError, setRevokeError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  const created = state.created;
  const createdId = created?.id;
  useEffect(() => {
    if (createdId) toast("API key created");
  }, [createdId, toast]);

  const claudeCommand = created
    ? `claude mcp add --transport http revtrail ${appUrl}/api/mcp --header "Authorization: Bearer ${created.key}"`
    : "";
  const cursorConfig = created
    ? JSON.stringify(
        {
          mcpServers: {
            revtrail: {
              url: `${appUrl}/api/mcp`,
              headers: { Authorization: `Bearer ${created.key}` },
            },
          },
        },
        null,
        2,
      )
    : "";

  function toggleSite(siteId: string) {
    setSelectedSites((current) =>
      current.includes(siteId) ? current.filter((id) => id !== siteId) : [...current, siteId],
    );
  }

  function revoke(id: string) {
    setPendingId(id);
    setRevokeError("");
    startTransition(async () => {
      try {
        const result = await revokeApiKeyAction(id);
        toast(result.revoked ? "API key revoked" : "This API key was already revoked");
        setConfirmId("");
        router.refresh();
      } catch {
        setRevokeError("Could not revoke this key. Reload the page and try again.");
      } finally {
        setPendingId("");
      }
    });
  }

  return (
    <SettingsStack>
      <Form action={createAction}>
        <Section
          index={0}
          title="Create an API key"
          description="Use a key to connect Claude Code, Cursor, or another MCP client to your Revtrail data."
          foot={
            <>
              <span>New keys are read only unless you choose read and write.</span>
              <Button
                type="submit"
                loading={creating}
                disabled={siteMode === "selected" && selectedSites.length === 0}
              >
                {creating ? "Creating key…" : "Create API key"}
              </Button>
            </>
          }
        >
          <div className={styles.form}>
            <div className={styles.twoUp}>
              <Field label="Key name" htmlFor="api-key-name">
                <Input
                  id="api-key-name"
                  name="name"
                  maxLength={80}
                  placeholder="Claude Code on my laptop"
                  required
                />
              </Field>
              <Field label="Permission" htmlFor="api-key-scope">
                <Select id="api-key-scope" name="scope" defaultValue="read">
                  <option value="read">Read only</option>
                  <option value="write">Read and write</option>
                </Select>
              </Field>
            </div>

            <fieldset className={styles.access}>
              <legend>Site access</legend>
              <div className={styles.choices}>
                <label className={styles.choice} data-checked={siteMode === "all"}>
                  <input
                    type="radio"
                    name="siteMode"
                    value="all"
                    checked={siteMode === "all"}
                    onChange={() => setSiteMode("all")}
                  />
                  <span>
                    <strong>All sites</strong>
                    <small>Current and future sites</small>
                  </span>
                </label>
                <label className={styles.choice} data-checked={siteMode === "selected"}>
                  <input
                    type="radio"
                    name="siteMode"
                    value="selected"
                    checked={siteMode === "selected"}
                    onChange={() => setSiteMode("selected")}
                  />
                  <span>
                    <strong>Only selected sites</strong>
                    <small>Pick the sites this key can read</small>
                  </span>
                </label>
              </div>
            </fieldset>

            {siteMode === "selected" &&
              (sites.length > 0 ? (
                <div className={styles.siteOptions}>
                  {sites.map((site) => (
                    <label className={styles.siteOption} key={site.id}>
                      <input
                        type="checkbox"
                        name="siteId"
                        value={site.id}
                        checked={selectedSites.includes(site.id)}
                        onChange={() => toggleSite(site.id)}
                      />
                      <span>
                        <strong>{site.name}</strong>
                        <small>{site.domain}</small>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <Notice tone="info">You do not have any sites to select yet.</Notice>
              ))}

            {state.error && <Notice tone="danger">{state.error}</Notice>}
          </div>
        </Section>
      </Form>

      {created && (
        <Section
          index={0}
          titleId="issued-key-heading"
          title="Your key is ready"
          description="Copy the key and configuration now. The secret is shown only after creation."
          plain
        >
          <Inner>
            <div className={styles.issued}>
              <CopyField value={created.key} label="API key" />
              <CodeTabs
                label="Client configuration"
                copyLabel="Copy configuration"
                tabs={[
                  { value: "claude", label: "Claude Code", code: claudeCommand },
                  { value: "cursor", label: "Cursor · mcp.json", code: cursorConfig },
                ]}
              />
            </div>
          </Inner>
        </Section>
      )}

      <Section
        index={1}
        title="Your API keys"
        description="Keys are stored as hashes. Revoke a key as soon as you no longer need it."
      >
        {keys.length > 0 ? (
          <Rows>
            {keys.map((key) => {
              const busy = isPending && pendingId === key.id;
              return (
                <Row
                  key={key.id}
                  lead={
                    <IconTile>
                      <KeyIcon />
                    </IconTile>
                  }
                  title={
                    <span className={styles.keyTitle} data-revoked={Boolean(key.revokedAt)}>
                      <span className={styles.keyName}>{key.name}</span>
                      <Badge tone={key.revokedAt ? "danger" : "neutral"}>
                        {key.revokedAt
                          ? `Revoked ${formatDate(key.revokedAt)}`
                          : key.scope === "read"
                            ? "Read only"
                            : "Read and write"}
                      </Badge>
                    </span>
                  }
                  meta={
                    <span className={styles.meta}>
                      <code>{key.prefix}…</code>
                      <span>{key.siteScope}</span>
                      <span>Created {formatDate(key.createdAt)}</span>
                      <span>
                        {key.lastUsedAt ? `Last used ${formatDate(key.lastUsedAt)}` : "Never used"}
                      </span>
                    </span>
                  }
                  actions={
                    key.revokedAt ? null : confirmId === key.id ? (
                      <>
                        <Button variant="ghost" small onClick={() => setConfirmId("")}>
                          Cancel
                        </Button>
                        <Button
                          variant="danger"
                          small
                          loading={busy}
                          onClick={() => revoke(key.id)}
                          aria-label={`Confirm revoking ${key.name}`}
                        >
                          {busy ? "Revoking…" : "Confirm revoke"}
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="secondary"
                        small
                        onClick={() => {
                          setRevokeError("");
                          setConfirmId(key.id);
                        }}
                      >
                        Revoke
                      </Button>
                    )
                  }
                />
              );
            })}
          </Rows>
        ) : (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <KeyIcon />
            </span>
            <strong>No API keys yet</strong>
            <span>Create a read-only key to connect an MCP client.</span>
          </div>
        )}
        {confirmId && (
          <p className={styles.confirmHint}>
            MCP clients using this key will stop working as soon as you revoke it.
          </p>
        )}
        {revokeError && (
          <div className={styles.confirmHint}>
            <Notice tone="danger">{revokeError}</Notice>
          </div>
        )}
      </Section>
    </SettingsStack>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );
}
