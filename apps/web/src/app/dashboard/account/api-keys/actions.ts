"use server";

import { z } from "zod";
import { createApiKey, revokeApiKey } from "@/lib/api-keys";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/site-access";

const createKeyInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name for this key.")
    .max(80, "Use 80 characters or fewer."),
  scope: z.enum(["read", "write"]),
});

export type ApiKeyActionState = {
  error: string | null;
  created: {
    id: string;
    name: string;
    key: string;
    prefix: string;
    scope: "read" | "write";
    siteIds: string[] | null;
    createdAt: string;
  } | null;
};

export async function createApiKeyAction(
  _previous: ApiKeyActionState,
  formData: FormData,
): Promise<ApiKeyActionState> {
  const parsed = createKeyInput.safeParse({
    name: formData.get("name"),
    scope: formData.get("scope"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the API key details and try again.",
      created: null,
    };
  }

  const allSites = formData.get("siteMode") === "all";
  const siteIds = formData
    .getAll("siteId")
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0);
  if (!allSites && siteIds.length === 0) {
    return { error: "Select at least one site or choose all sites.", created: null };
  }

  const user = await requireUser();
  try {
    const created = await createApiKey(await getDb(), {
      userId: user.id,
      name: parsed.data.name,
      scope: parsed.data.scope,
      siteIds: allSites ? null : siteIds,
    });
    return {
      error: null,
      created: { ...created, createdAt: created.createdAt.toISOString() },
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not create this API key.",
      created: null,
    };
  }
}

export async function revokeApiKeyAction(keyId: string) {
  const user = await requireUser();
  const revoked = await revokeApiKey(await getDb(), { userId: user.id, keyId });
  return { revoked };
}
