import { unstable_cache } from "next/cache";
import { desc } from "drizzle-orm";
import { db } from "@/lib/db/drizzle";
import { avatarTemplates, type AvatarTemplate } from "@/lib/db/schema";

export const AVATAR_TEMPLATES_TAG = "avatar-templates";

export const getCachedAvatarTemplates = unstable_cache(
  async (): Promise<AvatarTemplate[]> => {
    try {
      return await db
        .select()
        .from(avatarTemplates)
        .orderBy(desc(avatarTemplates.created_at));
    } catch (error) {
      console.error("getCachedAvatarTemplates error:", error);
      return [];
    }
  },
  ["avatar-templates-list"],
  {
    revalidate: 60,
    tags: [AVATAR_TEMPLATES_TAG],
  }
);

export function getSameOriginFrameUrl(rawUrl?: string | null): string | undefined {
  if (!rawUrl) return undefined;
  if (rawUrl.startsWith("/") || rawUrl.startsWith("data:")) return rawUrl;
  return `/api/avatar-frame?url=${encodeURIComponent(rawUrl)}`;
}
