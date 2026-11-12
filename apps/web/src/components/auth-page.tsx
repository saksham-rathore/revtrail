import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

type AuthPageProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthPage({ title, description, children }: AuthPageProps) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center px-5 py-12">
      <Link href="/" className="mb-5 w-fit text-sm font-semibold tracking-tight">
        Revtrail
      </Link>
      <Card className="shadow-sm">
        <CardContent className="space-y-6 p-6 sm:p-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
          {children}
        </CardContent>
      </Card>
    </main>
  );
}
