import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import ShareFooter from '@/components/atoms/share-footer';
import { db } from '@/lib/db/drizzle';
import { avatarTemplates } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { Metadata } from 'next';
import { connection } from 'next/server';
import { buildAvatarCollectionJsonLd, safeJsonLd } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tạo Avatar Chiến Dịch',
  description: 'Danh sách các mẫu avatar chiến dịch nổi bật từ DXMD Vietnam. Hãy chọn mẫu ưng ý và tạo avatar ủng hộ chiến dịch ngay hôm nay!',
  alternates: {
    canonical: '/avatar',
  },
  openGraph: {
    title: 'Tạo Avatar Chiến Dịch | DXMD Vietnam',
    description: 'Cùng tham gia tạo avatar ủng hộ các chiến dịch cộng đồng cùng DXMD Vietnam.',
    url: '/avatar',
    siteName: 'DXMD Vietnam',
    locale: 'vi_VN',
    type: 'website',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tạo Avatar Chiến Dịch | DXMD Vietnam',
    description: 'Cùng tham gia tạo avatar ủng hộ các chiến dịch cộng đồng cùng DXMD Vietnam.',
    images: ['/og-image.jpg'],
  },
};

async function getTemplates() {
  try {
    return await db.select().from(avatarTemplates).orderBy(desc(avatarTemplates.created_at));
  } catch (error) {
    console.error("Error reading from database", error);
    return [];
  }
}

export default async function AvatarMergeListPage() {
  await connection();
  const templates = await getTemplates();
  const jsonLd = buildAvatarCollectionJsonLd(templates);

  return (
    <main className="min-h-[calc(100dvh-3.5rem)] text-gray-100 flex flex-col font-sans relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      {/* Subtle ambient glow */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#c19d68]/40 to-transparent" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-[#c19d68]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex-1 flex flex-col items-center px-4 sm:px-6 pt-8 sm:pt-12 pb-6 relative z-10 w-full max-w-6xl mx-auto">
        {/* Unified DXMD Hero Header */}
        <div className="text-center mb-8 sm:mb-10 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-[#c19d68]/30 text-[#e2c28d] text-xs font-semibold tracking-wider uppercase mb-4">
            <img src="/dxmd-mark.png" alt="" width={16} height={16} className="w-4 h-4 object-contain" />
            <span>Chiến dịch DXMD Vietnam</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 tracking-tight uppercase font-avo-bold">
            Tạo Avatar Chiến Dịch
          </h1>
          <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
            Chọn khung chiến dịch bên dưới, tải ảnh cá nhân lên và tùy chỉnh để cùng DXMD Vietnam lan tỏa thông điệp tích cực.
          </p>
        </div>

        {/* Uniform Campaign Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 w-full">
          {templates.map((template: any) => (
            <Link
              href={`/avatar/${template.slug}`}
              key={template.slug}
              className="group relative rounded-2xl overflow-hidden bg-[#0e1e2e]/90 border border-white/10 hover:border-[#c19d68]/70 shadow-xl hover:shadow-[#c19d68]/15 hover:-translate-y-1 transition-all duration-300 flex flex-col"
            >
              {/* 1:1 Transparent Frame Stage */}
              <div className="relative aspect-square w-full overflow-hidden bg-gradient-to-b from-[#162d44] to-[#0c1a28] p-2.5">
                <div
                  className="absolute inset-0 opacity-[0.07] pointer-events-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                />
                <div className="relative w-full h-full rounded-xl overflow-hidden bg-[#09131d]/70 ring-1 ring-white/10">
                  {template.image_url ? (
                    <img
                      src={template.image_url}
                      alt={template.title}
                      loading="lazy"
                      className="w-full h-full object-contain transform group-hover:scale-[1.04] transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#162a40] flex items-center justify-center text-gray-500 text-xs">
                      Chưa có khung
                    </div>
                  )}
                </div>
              </div>

              {/* Uniform Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3 border-t border-white/5">
                <div className="space-y-1.5">
                  <h2 className="text-sm font-bold text-white font-avo-bold leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-[#e2c28d] transition-colors">
                    {template.title}
                  </h2>
                  {template.content && (
                    <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                      {template.content}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[#c19d68] text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Tạo avatar ngay
                  </span>
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {templates.length === 0 && (
          <div className="text-center py-16 px-6 w-full bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
            <h3 className="text-xl font-bold text-white mb-2">Chưa có chiến dịch nào</h3>
            <p className="text-gray-400 text-sm">Vui lòng kiểm tra lại sau hoặc liên hệ quản trị viên.</p>
          </div>
        )}
      </div>

      <ShareFooter />
    </main>
  );
}
