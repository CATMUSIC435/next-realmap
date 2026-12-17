import { MetadataRoute } from "next";
import { fetchSitemapEntries } from "@dxmd/wp-client/projects";
import { fetchNewsSitemapEntries } from "@dxmd/wp-client/news";
import { db } from "@dxmd/db/drizzle";
import { avatarTemplates } from "@dxmd/db/schema";
import { SITE_URL } from "@dxmd/shared/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  const nowIso = new Date().toISOString();

  const [projectEntries, newsEntries, avatarRows] = await Promise.all([
    fetchSitemapEntries().catch((err) => {
      console.error("Failed to fetch projects for sitemap:", err);
      return [] as Array<{ slug: string; lastModified: string; eventSlugs: string[] }>;
    }),
    fetchNewsSitemapEntries().catch((err) => {
      console.error("Failed to fetch news for sitemap:", err);
      return [] as Array<{ slug: string; modified: string }>;
    }),
    db
      .select({ slug: avatarTemplates.slug, updatedAt: avatarTemplates.updated_at })
      .from(avatarTemplates)
      .catch(() => [] as Array<{ slug: string; updatedAt: Date | null }>),
  ]);

  const projectUrls: MetadataRoute.Sitemap = [];
  for (const entry of projectEntries) {
    projectUrls.push({
      url: `${baseUrl}/du-an/${entry.slug}`,
      lastModified: entry.lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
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

  const newsUrls: MetadataRoute.Sitemap = newsEntries.map((post) => ({
    url: `${baseUrl}/tin-tuc/${post.slug}`,
    lastModified: post.modified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const avatarUrls: MetadataRoute.Sitemap = avatarRows.map((row) => ({
    url: `${baseUrl}/avatar/${row.slug}`,
    lastModified: row.updatedAt ? row.updatedAt.toISOString() : nowIso,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [
    {
      url: `${baseUrl}/`,
      lastModified: nowIso,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/tin-tuc`,
      lastModified: nowIso,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/avatar`,
      lastModified: nowIso,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/invitations`,
      lastModified: nowIso,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    ...projectUrls,
    ...newsUrls,
    ...avatarUrls,
  ];
}
