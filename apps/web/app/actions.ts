'use server';

import { db } from "@dxmd/db/drizzle";
import { invitations, invitationTemplates } from "@dxmd/db/schema";
import { wpFetchBuffer, wpRequest } from "@dxmd/wp-client/wp-fetch";
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

const DEFAULT_WP_MEDIA_URL = 'https://dxmdvietnam.vn/wp-json/wp/v2/media';

export async function saveInvitation(name: string, title: string, base64Image?: string) {
  try {
    let imageUrl = null;
    
    if (base64Image) {
      // Prepare image buffer
      const isJpeg = base64Image.startsWith('data:image/jpeg');
      const ext = isJpeg ? 'jpg' : 'png';
      const mimeType = isJpeg ? 'image/jpeg' : 'image/png';
      const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, 'base64');
      
      const fileName = `invitation-${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.${ext}`;

      // Upload to WordPress via TLS-safe wpRequest
      const wpUser = process.env.WP_USERNAME || '';
      const wpPass = process.env.WP_APP_PASSWORD || '';
      const wpRestUrl = process.env.WP_REST_URL || DEFAULT_WP_MEDIA_URL;
      
      const wpAuth = Buffer.from(`${wpUser}:${wpPass}`).toString('base64');
      
      const wpRes = await wpRequest(wpRestUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${wpAuth}`,
          'Content-Disposition': `attachment; filename="${fileName}"`,
          'Content-Type': mimeType
        },
        body: buffer
      });
      
      if (wpRes.ok) {
        const wpData = wpRes.json();
        imageUrl = wpData.source_url;
      } else {
        console.error('WordPress Upload failed:', wpRes.status, wpRes.text);
      }
    }

    // Generate unique slug
    const randomString = Math.random().toString(36).substring(2, 8);
    const slug = `${name.toLowerCase().replace(/\s+/g, '-')}-${randomString}`;

    const [inserted] = await db.insert(invitations).values({
      slug,
      name,
      title,
      image_url: imageUrl,
    }).returning({ slug: invitations.slug });
    
    // Revalidate the data page so it fetches the fresh list
    revalidatePath('/list');
    revalidatePath('/dashboard');
    
    return { success: true, slug: inserted.slug };
  } catch (error) {
    console.error('Failed to save invitation', error);
    return { success: false, error: 'Lỗi khi lưu dữ liệu vào cơ sở dữ liệu' };
  }
}

export async function saveInvitationTemplate(data: {
  id?: number;
  slug: string;
  name: string;
  title?: string;
  description?: string;
  background_url?: string;
  text_position_x: number;
  text_position_y: number;
  avatar_position_x?: number;
  avatar_position_y?: number;
  has_avatar: boolean;
  has_company?: boolean;
  save_user_info?: boolean;
}) {
  try {
    if (data.id) {
      await db.update(invitationTemplates)
        .set({ ...data, updated_at: new Date() })
        .where(eq(invitationTemplates.id, data.id));
    } else {
      // Check for duplicate slug
      const existing = await db.select().from(invitationTemplates).where(eq(invitationTemplates.slug, data.slug)).limit(1);
      if (existing.length > 0) {
        return { success: false, error: 'Slug này đã tồn tại, vui lòng chọn slug khác' };
      }
      await db.insert(invitationTemplates).values(data);
    }
    
    revalidatePath(`/invitations/${data.slug}`);
    revalidatePath('/invitations');
    revalidatePath('/dashboard/invitation-templates');
    return { success: true };
  } catch (error) {
    console.error('Failed to save template', error);
    return { success: false, error: 'Lỗi khi lưu template' };
  }
}

export async function getInvitationTemplateBySlug(slug: string) {
  try {
    const [template] = await db.select().from(invitationTemplates).where(eq(invitationTemplates.slug, slug)).limit(1);
    return template || null;
  } catch (error) {
    console.error('Failed to get template', error);
    return null;
  }
}

export async function getInvitationTemplates() {
  try {
    const templates = await db.select().from(invitationTemplates).orderBy(invitationTemplates.created_at);
    return templates;
  } catch (error) {
    console.error('Failed to get templates', error);
    return [];
  }
}

export async function deleteInvitationTemplate(id: number) {
  try {
    const template = await db.select().from(invitationTemplates).where(eq(invitationTemplates.id, id)).then(res => res[0]);
    await db.delete(invitationTemplates).where(eq(invitationTemplates.id, id));
    
    revalidatePath('/dashboard/invitation-templates');
    revalidatePath('/invitations');
    if (template) {
      revalidatePath(`/invitations/${template.slug}`);
      revalidatePath(`/avatar/${template.slug}`);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Failed to delete template', error);
    return { success: false, error: 'Lỗi khi xóa template' };
  }
}

export async function uploadTemplateBackground(base64Image: string, name: string) {
  try {
    const isJpeg = base64Image.startsWith('data:image/jpeg');
    const ext = isJpeg ? 'jpg' : 'png';
    const mimeType = isJpeg ? 'image/jpeg' : 'image/png';
    const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, 'base64');
    
    const fileName = `template-bg-${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.${ext}`;

    const wpUser = process.env.WP_USERNAME || '';
    const wpPass = process.env.WP_APP_PASSWORD || '';
    const wpRestUrl = process.env.WP_REST_URL || DEFAULT_WP_MEDIA_URL;
    
    const wpAuth = Buffer.from(`${wpUser}:${wpPass}`).toString('base64');
    
    const wpRes = await wpRequest(wpRestUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${wpAuth}`,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Type': mimeType
      },
      body: buffer
    });
    
    if (wpRes.ok) {
      const wpData = wpRes.json();
      return { success: true, url: wpData.source_url };
    } else {
      console.error('WordPress Upload failed:', wpRes.status, wpRes.text);
      return { success: false, error: 'Lỗi khi upload ảnh lên WordPress' };
    }
  } catch (error) {
    console.error('Failed to upload background', error);
    return { success: false, error: 'Lỗi hệ thống khi upload ảnh' };
  }
}

export async function getProxyImage(url: string) {
  try {
    const parsed = new URL(url);
    const allowedHosts = new Set([
      "dxmdvietnam.vn",
      "www.dxmdvietnam.vn",
      "marketing.dxmdvietnam.vn",
      "res.cloudinary.com",
      "dxmd.vn",
    ]);
    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      !allowedHosts.has(parsed.hostname.toLowerCase())
    ) {
      return url;
    }
    const { buffer, contentType } = await wpFetchBuffer(parsed.toString(), 10_000);
    const base64 = buffer.toString("base64");
    const type = contentType || "image/png";
    return `data:${type};base64,${base64}`;
  } catch (error) {
    console.error("Failed to proxy image", error);
    return url;
  }
}
