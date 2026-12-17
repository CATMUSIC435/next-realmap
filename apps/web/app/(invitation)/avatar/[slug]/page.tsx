import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import AvatarMergeEditor from '../editor';
import { buildAvatarDetailJsonLd, safeJsonLd } from "@dxmd/seo";
import { getCachedAvatarTemplates, getSameOriginFrameUrl } from "@dxmd/db/avatar-templates";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  try {
    const allRows = await getCachedAvatarTemplates();
    const template = allRows.find((t) => t.slug === params.slug);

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
        },
      };
    }
  } catch {
    // Fallback
  }

  return {
    title: 'Tạo Avatar Chiến Dịch',
    description: 'Tạo avatar chiến dịch cùng DXMD Vietnam.',
  };
}

export default async function AvatarMergeSlugPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;

  const allRows = await getCachedAvatarTemplates();
  const template = allRows.find((t) => t.slug === params.slug);

  if (!template) {
    redirect('/avatar');
  }

  // Same-origin CDN-cached URL (/api/avatar-frame?url=...) avoids SSR blocking and CORS tainting
  const editorTemplate = {
    title: template.title || undefined,
    content: template.content || undefined,
    image: getSameOriginFrameUrl(template.image_url),
    slug: template.slug || undefined,
  };

  const siblingTemplates = allRows.map((row) => ({
    slug: row.slug,
    title: row.title,
    content: row.content || '',
    image_url: getSameOriginFrameUrl(row.image_url) || '',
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
}
