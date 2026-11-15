import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
