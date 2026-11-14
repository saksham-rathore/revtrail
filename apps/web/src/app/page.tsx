import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-5 px-6">
      <p className="text-sm font-medium text-muted-foreground">Revtrail</p>
      <h1 className="text-4xl font-semibold tracking-tight">
        Analytics that stay out of your way.
      </h1>
      <p className="max-w-xl text-muted-foreground">A simple view of how people use your site.</p>
      <Link
        className="w-fit rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        href="/login"
      >
        Sign in
      </Link>
    </main>
  );
}
