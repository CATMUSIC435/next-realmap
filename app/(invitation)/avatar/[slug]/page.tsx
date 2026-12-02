import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import AvatarMergeEditor from '../editor';
import { db } from '@/lib/db/drizzle';
import { getProxyImage } from '@/app/actions';
import { avatarTemplates } from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';
import { connection } from 'next/server';
import { buildAvatarDetailJsonLd, safeJsonLd } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  const { connection } = await import('next/server');
  await connection();
  try {
    const template = await getTemplate(params.slug);

    if (template) {
      return {
        title: `Tạo Avatar - ${template.title}`,
        description: template.content || `Tham gia chiến dịch ${template.title} cùng DXMD Vietnam.`,
        alternates: {
          canonical: `/avatar/${template.slug}`,
        },
        openGraph: {
          title: `Tạo Avatar - ${template.title}`,
          description: template.content || `Tạo avatar chiến dịch ${template.title}`,
          url: `/avatar/${template.slug}`,
          images: template.image_url ? [template.image_url] : ['/og-image.jpg'],
        },
        twitter: {
          card: 'summary_large_image',
          title: `Tạo Avatar - ${template.title}`,
          description: template.content || `Tạo avatar chiến dịch ${template.title}`,
          images: template.image_url ? [template.image_url] : ['/og-image.jpg'],
        }
      };
    }
  } catch (error) {
    // Fallback
  }

  return {
    title: 'Tạo Avatar | DXMD Vietnam',
    description: 'Tạo avatar chiến dịch cùng DXMD Vietnam.'
  };
}


async function getTemplate(slug: string) {
  const [template] = await db.select().from(avatarTemplates).where(eq(avatarTemplates.slug, slug));
  return template;
}

export default async function AvatarMergeSlugPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const { connection } = await import('next/server');
  await connection();
  
  try {
    const [template, allRows] = await Promise.all([
      getTemplate(params.slug),
      db.select().from(avatarTemplates).orderBy(desc(avatarTemplates.created_at)),
    ]);

    if (!template) {
      redirect('/avatar');
    }

    // Map DB fields to what editor expects
    const editorTemplate = {
      title: template.title || undefined,
      content: template.content || undefined,
      image: template.image_url ? await getProxyImage(template.image_url).catch(() => template.image_url || undefined) : undefined,
      rawImageUrl: template.image_url || undefined,
      slug: template.slug || undefined,
    };

    const siblingTemplates = allRows.map((row) => ({
      slug: row.slug,
      title: row.title,
      content: row.content || '',
      image_url: row.image_url || '',
    }));

    const jsonLd = buildAvatarDetailJsonLd(template);

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
        <AvatarMergeEditor initialTemplate={editorTemplate} allTemplates={siblingTemplates} />
      </>
    );
  } catch (error) {
    console.error("Error reading from DB", error);
    redirect('/avatar');
  }
}
