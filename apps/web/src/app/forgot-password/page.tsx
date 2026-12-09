import Link from "next/link";
import { connection } from "next/server";
import { AuthPage } from "@/components/auth-page";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { isAuthEmailEnabled } from "@/lib/env";

export default async function ForgotPasswordPage() {
  await connection();
  if (!isAuthEmailEnabled()) {
    return (
      <AuthPage
        title="Password reset is unavailable"
        description="This deployment currently has account emails turned off."
        footer={<Link href="/login">Back to sign in</Link>}
      >
        {null}
      </AuthPage>
    );
  }
  return <ForgotPasswordForm />;
}
