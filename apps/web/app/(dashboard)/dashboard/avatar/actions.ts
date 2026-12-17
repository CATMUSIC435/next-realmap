"use server";

import { db } from "@dxmd/db/drizzle";
import { avatarTemplates, type AvatarTemplate } from "@dxmd/db/schema";
import { wpRequest } from "@dxmd/wp-client/wp-fetch";
import { eq, desc } from 'drizzle-orm';
import { revalidatePath, revalidateTag } from 'next/cache';
import sharp from 'sharp';
import { AVATAR_TEMPLATES_TAG } from "@dxmd/db/avatar-templates";

export interface AvatarTemplateInput {
  slug: string;
  title: string;
  content?: string | null;
  image_url?: string | null;
  start_date?: string | Date | null;
  end_date?: string | Date | null;
}

export async function uploadToWordPress(formData: FormData) {
  try {
    const file = formData.get('file') as File;
    if (!file) return { error: "No file uploaded" };

    const wpRestUrl = process.env.WP_REST_URL || 'https://dxmdvietnam.vn/wp-json/wp/v2/media';
    const wpUser = process.env.WP_USERNAME;
    const wpPass = process.env.WP_APP_PASSWORD;

    if (!wpRestUrl || !wpUser || !wpPass) {
      return { error: "Vui lòng cấu hình WP_REST_URL, WP_USERNAME, WP_APP_PASSWORD trong file .env" };
    }

    const authHeader = 'Basic ' + Buffer.from(`${wpUser}:${wpPass}`).toString('base64');
    const rawBuffer = Buffer.from(await file.arrayBuffer());

    let uploadBuffer: Buffer = rawBuffer;
    let uploadName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    let contentType = file.type || 'image/png';

    // Auto-optimize uploaded avatar frame to WebP (preserves alpha transparency, max 1080px)
    try {
      const meta = await sharp(rawBuffer).metadata();
      const maxDim = Math.min(Math.max(meta.width || 1080, meta.height || 1080), 1080);
      uploadBuffer = await sharp(rawBuffer)
        .resize(maxDim, maxDim, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 86, alphaQuality: 95, effort: 5 })
        .toBuffer();
      uploadName = uploadName.replace(/\.[^.]+$/, '') + '.webp';
      contentType = 'image/webp';
    } catch {
      // Fall back to original buffer if sharp cannot decode
    }

    const response = await wpRequest(wpRestUrl, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Disposition': `attachment; filename="${uploadName}"`,
        'Content-Type': contentType,
      },
      body: uploadBuffer,
    });

    if (!response.ok) {
      console.error("WP Upload Error:", response.text);
      return { error: `Tải ảnh lên WordPress thất bại: HTTP ${response.status} - ${response.text}` };
    }

    const data = response.json<{ source_url?: string }>();
    return { url: data.source_url || '' };
  } catch (error: unknown) {
    console.error("Upload Error Exception:", error);
    const message = error instanceof Error ? error.message : "Lỗi không xác định khi tải ảnh";
    return { error: message };
  }
}

export async function getAvatarTemplates(): Promise<AvatarTemplate[]> {
  return await db.select().from(avatarTemplates).orderBy(desc(avatarTemplates.created_at));
}

export async function createAvatarTemplate(data: AvatarTemplateInput) {
  await db.insert(avatarTemplates).values({
    slug: data.slug,
    title: data.title,
    content: data.content,
    image_url: data.image_url,
    start_date: data.start_date ? new Date(data.start_date) : null,
    end_date: data.end_date ? new Date(data.end_date) : null,
  });
  revalidateTag(AVATAR_TEMPLATES_TAG, 'max');
  revalidatePath('/dashboard/avatar');
  revalidatePath('/');
  revalidatePath('/avatar');
}

export async function updateAvatarTemplate(id: number, data: AvatarTemplateInput) {
  await db.update(avatarTemplates).set({
    slug: data.slug,
    title: data.title,
    content: data.content,
    image_url: data.image_url,
    start_date: data.start_date ? new Date(data.start_date) : null,
    end_date: data.end_date ? new Date(data.end_date) : null,
    updated_at: new Date()
  }).where(eq(avatarTemplates.id, id));
  revalidateTag(AVATAR_TEMPLATES_TAG, 'max');
  revalidatePath('/dashboard/avatar');
  revalidatePath('/');
  revalidatePath('/avatar');
  revalidatePath(`/avatar/${data.slug}`);
}

export async function deleteAvatarTemplate(id: number) {
  await db.delete(avatarTemplates).where(eq(avatarTemplates.id, id));
  revalidateTag(AVATAR_TEMPLATES_TAG, 'max');
  revalidatePath('/dashboard/avatar');
  revalidatePath('/');
  revalidatePath('/avatar');
}
