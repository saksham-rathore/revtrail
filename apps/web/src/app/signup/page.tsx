import { connection } from "next/server";
import { SignupForm } from "@/components/signup-form";
import { getEnabledOAuthProviders, isAuthEmailEnabled } from "@/lib/env";

export default async function SignupPage() {
  await connection();
  return (
    <SignupForm providers={getEnabledOAuthProviders()} authEmailEnabled={isAuthEmailEnabled()} />
  );
}
