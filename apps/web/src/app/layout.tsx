import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider, themeScript } from "@/components/theme/theme-provider";

export const metadata: Metadata = {
  title: {
    default: "Revtrail — simple, privacy-friendly web analytics",
    template: "%s | Revtrail",
  },
  description: "Simple, privacy-friendly web analytics for founders and small teams.",
  openGraph: {
    title: "Revtrail — simple, privacy-friendly web analytics",
    description:
      "Understand your website traffic, campaigns, and custom events with a small, cookieless script.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: constant theme bootstrap script, no user input */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
