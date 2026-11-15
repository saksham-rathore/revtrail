import type { MetadataRoute } from "next";

const siteUrl = "https://revtrail.app";

const publicPaths = [
  "/",
  "/demo",
  "/privacy",
  "/docs",
  "/docs/install",
  "/docs/custom-events",
  "/docs/identify",
  "/docs/single-page-apps",
  "/docs/utm-campaigns",
  "/docs/exclude-visits",
  "/docs/localhost",
  "/docs/proxying",
  "/docs/privacy",
  "/docs/faq",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({
    url: new URL(path, siteUrl).toString(),
  }));
}
