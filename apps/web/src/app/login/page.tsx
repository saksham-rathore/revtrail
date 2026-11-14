import { OAuthButtons } from "@/components/oauth-buttons";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">Revtrail</p>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in to your account</h1>
      </div>
      <OAuthButtons />
    </main>
  );
}
