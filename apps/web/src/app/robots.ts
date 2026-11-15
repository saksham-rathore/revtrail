import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/dashboard/",
        "/forgot-password",
        "/login",
        "/reset-password",
        "/signup",
      ],
    },
    sitemap: "https://revtrail.app/sitemap.xml",
  };
}
