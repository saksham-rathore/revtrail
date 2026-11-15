"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { disconnectDodo, saveDodoWebhookSecret } from "@/lib/revenue/integrations";
import { requireSite } from "@/lib/site-access";

export async function connectDodoIntegration(formData: FormData) {
  const siteId = requiredText(formData, "siteId", 255);
  const webhookSecret = requiredText(formData, "webhookSecret", 500);
  if (webhookSecret.length < 8) throw new Error("Enter the Dodo webhook signing secret.");

  const site = await requireSite(siteId);
  await saveDodoWebhookSecret(await getDb(), site.id, webhookSecret);
  revalidatePath(`/dashboard/${site.id}/settings`);
  redirect(`/dashboard/${site.id}/settings`);
}

export async function disconnectDodoIntegration(formData: FormData) {
  const siteId = requiredText(formData, "siteId", 255);
  const site = await requireSite(siteId);
  await disconnectDodo(await getDb(), site.id);
  revalidatePath(`/dashboard/${site.id}/settings`);
  redirect(`/dashboard/${site.id}/settings`);
}

function requiredText(formData: FormData, field: string, maxLength: number): string {
  const value = formData.get(field);
  if (typeof value !== "string") throw new Error(`Missing ${field}.`);
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) throw new Error(`Invalid ${field}.`);
  return normalized;
}
