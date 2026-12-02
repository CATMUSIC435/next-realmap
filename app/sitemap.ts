import { MetadataRoute } from "next";
import { fetchSitemapEntries } from "@/lib/projects";
import { SITE_URL } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;

  let entries: Array<{ slug: string; lastModified: string; eventSlugs: string[] }> = [];
  try {
    entries = await fetchSitemapEntries();
  } catch (err) {
    console.error("Failed to fetch projects for sitemap", err);
  }

  const projectUrls: MetadataRoute.Sitemap = [];
  for (const entry of entries) {
    projectUrls.push({
      url: `${baseUrl}/du-an/${entry.slug}`,
      lastModified: entry.lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    });

    for (const eventSlug of entry.eventSlugs) {
      projectUrls.push({
        url: `${baseUrl}/du-an/${entry.slug}/${eventSlug}`,
        lastModified: entry.lastModified,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date().toISOString(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    ...projectUrls,
  ];
}
