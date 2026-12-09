import { connection } from "next/server";
import { LoginForm } from "@/components/login-form";
import { getEnabledOAuthProviders, isAuthEmailEnabled } from "@/lib/env";

export default async function LoginPage() {
  await connection();
  return (
    <LoginForm providers={getEnabledOAuthProviders()} authEmailEnabled={isAuthEmailEnabled()} />
  );
}
