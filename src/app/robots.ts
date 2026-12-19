import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://wessall.online";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/creators", "/campaigns", "/faq", "/terms", "/privacy"],
        disallow: ["/admin", "/dashboard", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
