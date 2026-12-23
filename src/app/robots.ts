import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/**
 * Search engines and AI assistants (GPTBot, ClaudeBot, PerplexityBot, Google-Extended…) may read every public
 * page; the owner's admin, the API and clients' private booking links stay out.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/booking/", "/account", "/links"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
