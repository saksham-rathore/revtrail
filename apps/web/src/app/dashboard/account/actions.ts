"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/site-access";

export async function setAccountPassword(newPassword: string) {
  await requireUser();

  if (newPassword.length < 8) {
    return { success: false, error: "Use at least 8 characters for your password." };
  }

  try {
    await auth.api.setPassword({ body: { newPassword }, headers: await headers() });
    return { success: true };
  } catch {
    return {
      success: false,
      error: "Could not set your password. Refresh the page and try again.",
    };
  }
}
