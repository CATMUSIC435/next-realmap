import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Compass,
  MapPin,
  Tag,
  User,
  ChevronRight,
} from "lucide-react";
import NewsHeader from "@/components/news/NewsHeader";
import {
  ArticleShareBar,
  ArticleToc,
  ReadingProgressBar,
} from "@/components/news/ArticleReaderEnhancements";
import {
  fetchNewsBySlug,
  fetchNewsList,
  formatNewsDate,
  matchRelatedProjects,
} from "@dxmd/wp-client/news";
import { fetchProjectList } from "@dxmd/wp-client/projects";
import { buildNewsArticleJsonLd, safeJsonLd } from "@dxmd/seo";
import { getOptimizedThumbUrl, SITE_URL } from "@dxmd/shared/utils";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await fetchNewsBySlug(slug);

  if (!article) {
    return {
      title: "Bài viết không tồn tại",
      robots: { index: false, follow: false },
    };
  }

  const rawDesc = article.excerpt || article.plainTextSummary;
  const description =
    rawDesc.length > 158 ? `${rawDesc.slice(0, 155).replace(/\s+\S*$/, "")}…` : rawDesc;
  const ogImage = article.image || `${SITE_URL}/og-image.jpg`;

  return {
    title: article.title,
    description,
    keywords: [
      ...article.categories.map((c) => c.name),
      ...article.tags.map((t) => t.name),
      "DXMD Vietnam",
      "tin tức bất động sản",
    ],
    alternates: {
      canonical: `/tin-tuc/${article.slug}`,
    },
    openGraph: {
      type: "article",
      locale: "vi_VN",
      url: `/tin-tuc/${article.slug}`,
      siteName: "DXMD RealMap",
      title: article.title,
      description,
      publishedTime: article.date,
      modifiedTime: article.modified,
      section: article.categories[0]?.name || "Tin tức bất động sản",
      tags: article.tags.map((t) => t.name),
      authors: [article.authorName],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [ogImage],
    },
  };
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [article, latestPosts, allProjects] = await Promise.all([
    fetchNewsBySlug(slug),
    fetchNewsList(24),
    fetchProjectList().catch(() => []),
  ]);

  if (!article) {
    notFound();
  }

  const primaryCategory = article.categories[0];
  const canonicalUrl = `${SITE_URL}/tin-tuc/${article.slug}`;
  const jsonLd = buildNewsArticleJsonLd(article);
  const relatedProjects = matchRelatedProjects(article, allProjects, 3);

  // Pick related posts preferring same category, excluding current post
  const sameCategory = latestPosts.filter(
    (p) =>
      p.slug !== article.slug &&
      primaryCategory &&
      p.categories.some((c) => c.slug === primaryCategory.slug)
  );
  const relatedPosts = [
    ...sameCategory,
    ...latestPosts.filter(
      (p) => p.slug !== article.slug && !sameCategory.some((sc) => sc.slug === p.slug)
    ),
  ].slice(0, 4);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 flex flex-col font-sans">
      <ReadingProgressBar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <NewsHeader />

      <main className="flex-1 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10 w-full">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-6"
        >
          <Link href="/" className="hover:text-blue-700 font-medium transition-colors">
            Trang chủ
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link href="/tin-tuc" className="hover:text-blue-700 font-medium transition-colors">
            Tin tức
          </Link>
          {primaryCategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <Link
                href={`/tin-tuc?chuyen-muc=${encodeURIComponent(primaryCategory.slug)}`}
                className="hover:text-blue-700 font-medium transition-colors"
              >
                {primaryCategory.name}
              </Link>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Article Body Column */}
          <article className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            {/* Article Header */}
            <div className="p-6 sm:p-8 lg:p-10 pb-0 space-y-4">
              {primaryCategory && (
                <Link
                  href={`/tin-tuc?chuyen-muc=${encodeURIComponent(primaryCategory.slug)}`}
                  className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold uppercase tracking-wide transition-colors"
                >
                  {primaryCategory.name}
                </Link>
              )}

              <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-slate-900 leading-tight tracking-tight">
                {article.title}
              </h1>

              {/* Meta & Share Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-5 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 font-medium">
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-semibold">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    {article.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <time dateTime={article.date}>{formatNewsDate(article.date)}</time>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {article.readingMinutes} phút đọc
                  </span>
                </div>

                <ArticleShareBar title={article.title} canonicalUrl={canonicalUrl} />
              </div>
            </div>

            {/* Featured Cover Image */}
            {article.image && (
              <figure className="px-6 sm:px-8 lg:px-10 pt-6">
                <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70">
                  <img
                    src={getOptimizedThumbUrl(article.image, 1100, 82)}
                    alt={article.title}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-auto max-h-[520px] object-cover"
                  />
                </div>
              </figure>
            )}

            {/* Mobile Collapsible TOC + Rich Content */}
            <div className="p-6 sm:p-8 lg:p-10">
              <ArticleToc items={article.toc} variant="mobile" />

              <div
                className="prose prose-slate prose-base sm:prose-lg max-w-none
                  prose-headings:font-extrabold prose-headings:text-slate-900 prose-headings:scroll-mt-24
                  prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:mt-8 prose-h2:mb-4
                  prose-h3:text-lg sm:prose-h3:text-xl prose-h3:mt-6 prose-h3:mb-3
                  prose-p:text-slate-700 prose-p:leading-relaxed
                  prose-a:text-blue-700 prose-a:font-semibold prose-a:no-underline hover:prose-a:underline
                  prose-img:rounded-2xl prose-img:shadow-sm prose-img:mx-auto prose-img:my-6
                  prose-figcaption:text-center prose-figcaption:text-xs prose-figcaption:text-slate-500
                  prose-blockquote:border-l-4 prose-blockquote:border-blue-600 prose-blockquote:bg-blue-50/50 prose-blockquote:py-2 prose-blockquote:px-4 prose-blockquote:rounded-r-xl
                  prose-strong:text-slate-900"
                dangerouslySetInnerHTML={{ __html: article.contentHtml }}
              />

              {/* Tags + Back link */}
              <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {article.tags.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-slate-400" />
                    {article.tags.map((tag) => (
                      <Link
                        key={tag.id}
                        href={`/tin-tuc?q=${encodeURIComponent(tag.name)}`}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 text-xs font-medium transition-colors"
                      >
                        #{tag.name}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div />
                )}

                <Link
                  href="/tin-tuc"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-700 shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Về trang Tin tức</span>
                </Link>
              </div>
            </div>
          </article>

          {/* Sticky Right Sidebar: TOC + Related RealMap 3D Projects */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
            <ArticleToc items={article.toc} variant="desktop" />

            {/* Auto-matched RealMap 3D Projects */}
            {relatedProjects.length > 0 && (
              <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <Compass className="w-4 h-4 text-blue-600" />
                    <span>Khám phá dự án liên quan</span>
                  </h2>
                  <Link href="/" className="text-xs font-bold text-blue-600 hover:underline">
                    Bản đồ 3D
                  </Link>
                </div>

                <div className="space-y-3">
                  {relatedProjects.map((project) => (
                    <Link
                      key={project.id}
                      href={`/du-an/${project.slug}`}
                      className="group flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50/80 hover:bg-blue-50/70 border border-slate-100 hover:border-blue-200 transition-all"
                    >
                      <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                        <img
                          src={getOptimizedThumbUrl(project.image, 160, 74)}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 truncate">
                          {project.title}
                        </h3>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                          <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                          <span>{project.region}</span>
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Related News Section */}
        {relatedPosts.length > 0 && (
          <section aria-label="Bài viết liên quan" className="mt-12 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">Bài viết liên quan</h2>
              <Link
                href="/tin-tuc"
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
              >
                <span>Xem tất cả</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/tin-tuc/${post.slug}`}
                  className="group rounded-2xl overflow-hidden bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                    {post.image ? (
                      <img
                        src={getOptimizedThumbUrl(post.image, 440, 75)}
                        alt={post.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        DXMD
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 leading-snug line-clamp-2 transition-colors">
                      {post.title}
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      {formatNewsDate(post.date)} • {post.readingMinutes} phút đọc
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="mt-12 bg-slate-900 text-slate-400 border-t border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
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
