import type { MetadataRoute } from "next";
import { SITE_URL } from "@dxmd/shared/utils";

export default function robots(): MetadataRoute.Robots {
  const publicAllow = [
    "/",
    "/du-an/",
    "/tin-tuc/",
    "/avatar/",
    "/invitations/",
    "/llms.txt",
    "/llms-full.txt",
  ];
  const privateDisallow = ["/api/", "/dashboard/", "/share/"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: publicAllow,
        disallow: privateDisallow,
      },
      // Explicitly welcome AI Search & Answer Engine crawlers (AIO / GEO / AEO)
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "anthropic-ai",
          "Google-Extended",
          "Applebot-Extended",
        ],
        allow: publicAllow,
        disallow: privateDisallow,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
