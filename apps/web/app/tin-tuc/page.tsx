import type { Metadata } from "next";
import Link from "next/link";
import NewsHeader from "@/components/news/NewsHeader";
import NewsDirectoryClient from "@/components/news/NewsDirectoryClient";
import { fetchNewsCategories, fetchNewsPage } from "@dxmd/wp-client/news";
import { fetchProjectList } from "@dxmd/wp-client/projects";
import { buildNewsListJsonLd, safeJsonLd } from "@dxmd/seo";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Tin Tức Bất Động Sản, Thị Trường & Dự Án",
  description:
    "Cập nhật tin tức thị trường bất động sản TP.HCM, Bình Dương, Đồng Nai, tiến độ dự án nổi bật, hạ tầng Metro và hoạt động mới nhất từ DXMD Vietnam.",
  keywords: [
    "tin tức bất động sản",
    "tin tức DXMD Vietnam",
    "thị trường bất động sản TP.HCM",
    "bất động sản Bình Dương",
    "tiến độ dự án căn hộ",
    "căn hộ TOD Metro số 1",
  ],
  alternates: {
    canonical: "/tin-tuc",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "/tin-tuc",
    siteName: "DXMD RealMap",
    title: "Tin Tức Bất Động Sản & Thị Trường | DXMD Vietnam",
    description:
      "Tổng hợp tin tức thị trường, phân tích hạ tầng, tiến độ dự án và sự kiện chính thức từ Công ty Cổ phần DXMD Việt Nam.",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Tin tức DXMD Vietnam" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tin Tức Bất Động Sản & Thị Trường | DXMD Vietnam",
    description:
      "Cập nhật tin tức thị trường bất động sản, hạ tầng và dự án nổi bật từ DXMD Vietnam.",
    images: ["/og-image.jpg"],
  },
};

export default async function NewsPage() {
  const [firstPage, categories, projects] = await Promise.all([
    fetchNewsPage({ page: 1, perPage: 16 }),
    fetchNewsCategories(),
    fetchProjectList().catch(() => []),
  ]);

  const jsonLd = buildNewsListJsonLd(firstPage.posts);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 flex flex-col font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <NewsHeader />

      <main className="flex-1">
        <NewsDirectoryClient
          initialPage={firstPage}
          categories={categories}
          featuredProjects={projects}
        />
      </main>

      <footer className="mt-14 bg-slate-900 text-slate-400 border-t border-slate-800">
        <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <img src="/dxmd-mark.png" alt="DXMD" width={20} height={20} className="w-5 h-5 object-contain" />
            <span className="font-semibold text-slate-200">
              © 2026 CÔNG TY CỔ PHẦN DXMD VIỆT NAM
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-white transition-colors">
              Bản đồ 3D
            </Link>
            <Link href="/tin-tuc" className="hover:text-white transition-colors">
              Tin tức
            </Link>
            <Link href="/avatar" className="hover:text-white transition-colors">
              Tạo Avatar
            </Link>
            <Link href="/invitations" className="hover:text-white transition-colors">
              Thư mời
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
