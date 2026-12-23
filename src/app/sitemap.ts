import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getCatalogue } from "@/server/catalogue";
import { servicePath } from "@/server/seo/structured-data";

/** Every public page, plus one page per style from the live catalogue. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalogue = await getCatalogue();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" | "yearly") => ({
    url: `${site.url}${path === "/" ? "" : path}`,
    changeFrequency,
    priority,
  });

  return [
    page("/", 1, "weekly"),
    page("/services", 0.9, "weekly"),
    ...catalogue.flatMap((c) => c.services).map((s) => page(servicePath(s), 0.8, "monthly")),
    page("/book", 0.8, "daily"),
    page("/home-service", 0.8, "monthly"),
    page("/reviews", 0.7, "weekly"),
    page("/policies", 0.5, "monthly"),
    page("/contact", 0.6, "monthly"),
    page("/terms", 0.2, "yearly"),
    page("/privacy", 0.2, "yearly"),
    page("/cookies", 0.1, "yearly"),
  ];
}
