import { cache } from "react";
import { wpFetchJson, wpRequest } from "./wpFetch";
import { getOptimizedThumbUrl } from "@dxmd/shared/utils";
import type { ProjectListItem } from "@dxmd/shared/types/project";

const WP_API_BASE = "https://dxmdvietnam.vn/wp-json/wp/v2";

export interface NewsCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
  parent: number;
}

export interface NewsTag {
  id: number;
  name: string;
  slug: string;
}

export interface NewsTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface NewsListItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  date: string;
  modified: string;
  categories: NewsCategory[];
  tags: NewsTag[];
  readingMinutes: number;
  wordCount: number;
  sourceLink: string;
}

export interface NewsDetail extends NewsListItem {
  contentHtml: string;
  plainTextSummary: string;
  toc: NewsTocItem[];
  authorName: string;
}

interface WpRawTerm {
  id: number;
  name: string;
  slug: string;
  count?: number;
  parent?: number;
  taxonomy?: string;
}

interface WpRawPost {
  id: number;
  slug: string;
  date: string;
  modified: string;
  link?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  jetpack_featured_media_url?: string;
  categories?: number[];
  _embedded?: {
    "wp:featuredmedia"?: Array<{ source_url?: string }>;
    "wp:term"?: WpRawTerm[][];
    author?: Array<{ name?: string }>;
  };
}

export function decodeHtmlEntities(input: string): string {
  if (!input) return "";
  const named: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#039;": "'",
    "&apos;": "'",
    "&nbsp;": " ",
    "&ndash;": "–",
    "&mdash;": "—",
    "&hellip;": "…",
    "&lsquo;": "‘",
    "&rsquo;": "’",
    "&ldquo;": "“",
    "&rdquo;": "”",
  };
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&[a-zA-Z0-9]+;/g, (entity) => named[entity] ?? entity);
}

export function stripHtmlToText(html: string): string {
  return decodeHtmlEntities(
    (html || "")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function slugifyHeading(text: string, index: number): string {
  const base = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base ? `muc-${base}-${index}` : `muc-${index}`;
}

function normalizeImageUrl(url?: string): string {
  if (!url) return "";
  return url.trim().replace(/^http:\/\//i, "https://");
}

function computeReadingStats(html: string): { wordCount: number; readingMinutes: number } {
  const text = stripHtmlToText(html);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const readingMinutes = Math.max(1, Math.round(words / 220));
  return { wordCount: words, readingMinutes };
}

/**
 * Sanitizes WordPress article HTML, optimizes inline dxmdvietnam.vn images via /api/thumb,
 * adds lazy loading, and extracts a clean H2/H3 Table of Contents.
 */
export function processArticleHtml(rawHtml: string): {
  html: string;
  toc: NewsTocItem[];
} {
  const toc: NewsTocItem[] = [];
  let headingCounter = 0;

  let html = (rawHtml || "")
    // Strip dangerous blocks
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<object[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[^>]*>/gi, "")
    .replace(/<form[\s\S]*?<\/form>/gi, "")
    // Strip inline event handlers & javascript: URLs
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
    // Upgrade http://dxmdvietnam.vn to https://
    .replace(/http:\/\/(www\.)?dxmdvietnam\.vn/gi, "https://dxmdvietnam.vn");

  // Inject heading IDs and build TOC from <h2> and <h3>
  html = html.replace(
    /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (_match, tag: string, attrs: string, inner: string) => {
      const plain = stripHtmlToText(inner);
      if (!plain || plain.length < 3) {
        return `<${tag}${attrs}>${inner}</${tag}>`;
      }
      headingCounter += 1;
      const id = slugifyHeading(plain, headingCounter);
      const level = tag.toLowerCase() === "h2" ? 2 : 3;
      toc.push({ id, text: plain, level });

      const cleanAttrs = attrs.replace(/\sid\s*=\s*("[^"]*"|'[^']*')/gi, "");
      return `<${tag} id="${id}"${cleanAttrs}>${inner}</${tag}>`;
    }
  );

  // Optimize inline images & drop redundant srcset pointing to huge raw files
  html = html.replace(/<img\b([^>]*?)>/gi, (_match, rawAttrs: string) => {
    const srcMatch = rawAttrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (!srcMatch) return "";

    const originalSrc = normalizeImageUrl(srcMatch[1]);
    const optimizedSrc = getOptimizedThumbUrl(originalSrc, 960, 80);

    let attrs = rawAttrs
      .replace(/\bsrc\s*=\s*["'][^"']*["']/gi, `src="${optimizedSrc}"`)
      .replace(/\bsrcset\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\bsizes\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\bloading\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\bdecoding\s*=\s*["'][^"']*["']/gi, "");

    if (!/\balt\s*=/i.test(attrs)) {
      attrs += ' alt="Hình ảnh bài viết DXMD Vietnam"';
    }

    return `<img${attrs} loading="lazy" decoding="async" />`;
  });

  // Make external links open safely in a new tab
  html = html.replace(/<a\b([^>]*?)>/gi, (_match, rawAttrs: string) => {
    const hrefMatch = rawAttrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    const href = hrefMatch?.[1] || "";
    const isExternal = /^https?:\/\//i.test(href) && !href.includes("dxmd.vn");
    if (!isExternal) return `<a${rawAttrs}>`;
    let attrs = rawAttrs
      .replace(/\btarget\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\brel\s*=\s*["'][^"']*["']/gi, "");
    return `<a${attrs} target="_blank" rel="noopener noreferrer">`;
  });

  return { html, toc };
}

function mapRawPostToListItem(raw: WpRawPost): NewsListItem {
  const embeddedTerms = raw._embedded?.["wp:term"] || [];
  const rawCategories = (embeddedTerms[0] || []).map((t) => ({
    id: t.id,
    name: decodeHtmlEntities(t.name),
    slug: t.slug,
    count: t.count || 0,
    parent: t.parent || 0,
  }));
  const rawTags = (embeddedTerms[1] || []).map((t) => ({
    id: t.id,
    name: decodeHtmlEntities(t.name),
    slug: t.slug,
  }));

  // Prefer specific child categories over generic "Tin tức" when displaying badges
  const specificCats = rawCategories.filter((c) => c.slug !== "tin-tuc");
  const categories = specificCats.length > 0 ? specificCats : rawCategories;

  const image = normalizeImageUrl(
    raw._embedded?.["wp:featuredmedia"]?.[0]?.source_url ||
      raw.jetpack_featured_media_url ||
      ""
  );

  const title = decodeHtmlEntities(stripHtmlToText(raw.title?.rendered || "Tin tức DXMD Vietnam"));
  const rawExcerpt = stripHtmlToText(raw.excerpt?.rendered || "");
  const fallbackExcerpt = stripHtmlToText(raw.content?.rendered || "").slice(0, 220);
  const excerpt = (rawExcerpt || fallbackExcerpt).replace(/\[\u2026\]|\[\.\.\.\]/g, "…").trim();
  const { wordCount, readingMinutes } = computeReadingStats(
    raw.content?.rendered || raw.excerpt?.rendered || ""
  );

  return {
    id: raw.id,
    slug: raw.slug,
    title,
    excerpt,
    image,
    date: raw.date,
    modified: raw.modified || raw.date,
    categories,
    tags: rawTags,
    readingMinutes,
    wordCount,
    sourceLink: raw.link || `https://dxmdvietnam.vn/${raw.slug}/`,
  };
}

export const fetchNewsCategories = cache(async (): Promise<NewsCategory[]> => {
  try {
    const raw = await wpFetchJson<WpRawTerm[]>(
      `${WP_API_BASE}/categories?per_page=50&hide_empty=true`,
      12_000
    );
    return (Array.isArray(raw) ? raw : [])
      .filter((c) => (c.count || 0) > 0 && c.slug !== "tin-tuc" && c.slug !== "uncategorized")
      .map((c) => ({
        id: c.id,
        name: decodeHtmlEntities(c.name),
        slug: c.slug,
        count: c.count || 0,
        parent: c.parent || 0,
      }))
      .sort((a, b) => b.count - a.count);
  } catch (err) {
    console.error("fetchNewsCategories error:", err);
    return [];
  }
});

export interface NewsPageResult {
  posts: NewsListItem[];
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export async function fetchNewsPage(options: {
  page?: number;
  perPage?: number;
  categoryId?: number;
  search?: string;
} = {}): Promise<NewsPageResult> {
  const page = Math.max(1, Math.floor(options.page || 1));
  const perPage = Math.min(Math.max(1, Math.floor(options.perPage || 16)), 50);

  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
    _embed: "wp:featuredmedia,wp:term",
    _fields:
      "id,slug,date,modified,link,title,excerpt,content,categories,jetpack_featured_media_url,_links,_embedded",
  });

  if (options.categoryId && Number.isFinite(options.categoryId)) {
    params.set("categories", String(options.categoryId));
  }
  if (options.search && options.search.trim()) {
    params.set("search", options.search.trim().slice(0, 120));
  }

  try {
    const res = await wpRequest(`${WP_API_BASE}/posts?${params.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      timeoutMs: 8_000,
    });

    // WordPress returns 400 rest_post_invalid_page_number when page > totalPages
    if (res.status === 400) {
      return { posts: [], page, perPage, total: 0, totalPages: Math.max(1, page - 1), hasMore: false };
    }
    if (!res.ok) {
      throw new Error(`WP posts HTTP ${res.status}`);
    }

    const raw = res.json<WpRawPost[]>();
    const posts = (Array.isArray(raw) ? raw : []).map(mapRawPostToListItem);
    const total = parseInt(String(res.headers["x-wp-total"] || posts.length), 10) || posts.length;
    const totalPages =
      parseInt(String(res.headers["x-wp-totalpages"] || "1"), 10) || 1;

    return {
      posts,
      page,
      perPage,
      total,
      totalPages,
      hasMore: page < totalPages,
    };
  } catch (err) {
    console.error("fetchNewsPage error:", err);
    return { posts: [], page, perPage, total: 0, totalPages: 1, hasMore: false };
  }
}

export const fetchNewsList = cache(async (limit = 48): Promise<NewsListItem[]> => {
  try {
    const perPage = Math.min(Math.max(limit, 1), 100);
    const raw = await wpFetchJson<WpRawPost[]>(
      `${WP_API_BASE}/posts?per_page=${perPage}&_embed=wp:featuredmedia,wp:term&_fields=id,slug,date,modified,link,title,excerpt,content,categories,jetpack_featured_media_url,_links,_embedded`,
      8_000
    );
    return (Array.isArray(raw) ? raw : []).map(mapRawPostToListItem);
  } catch (err) {
    console.error("fetchNewsList error:", err);
    return [];
  }
});

export const fetchNewsBySlug = cache(async (slug: string): Promise<NewsDetail | null> => {
  if (!slug) return null;
  try {
    const raw = await wpFetchJson<WpRawPost[]>(
      `${WP_API_BASE}/posts?slug=${encodeURIComponent(slug)}&_embed=wp:featuredmedia,wp:term,author`,
      12_000
    );
    if (!Array.isArray(raw) || raw.length === 0) return null;

    const post = raw[0];
    const base = mapRawPostToListItem(post);
    const { html, toc } = processArticleHtml(post.content?.rendered || "");
    const plainText = stripHtmlToText(post.content?.rendered || base.excerpt);
    const authorName =
      decodeHtmlEntities(post._embedded?.author?.[0]?.name || "") || "Ban Biên Tập DXMD Vietnam";

    return {
      ...base,
      contentHtml: html,
      plainTextSummary: plainText.slice(0, 420),
      toc,
      authorName,
    };
  } catch (err) {
    console.error(`fetchNewsBySlug(${slug}) error:`, err);
    return null;
  }
});

export const fetchNewsSitemapEntries = cache(
  async (): Promise<Array<{ slug: string; modified: string }>> => {
    try {
      const raw = await wpFetchJson<Array<{ slug: string; modified?: string; date?: string }>>(
        `${WP_API_BASE}/posts?per_page=100&_fields=slug,modified,date`,
        15_000
      );
      return (Array.isArray(raw) ? raw : [])
        .filter((p) => Boolean(p.slug))
        .map((p) => ({
          slug: p.slug,
          modified: p.modified || p.date || new Date().toISOString(),
        }));
    } catch (err) {
      console.error("fetchNewsSitemapEntries error:", err);
      return [];
    }
  }
);

/**
 * Matches relevant RealMap projects mentioned inside a news article
 * to build strong internal topic clusters (News <-> 3D Map).
 */
export function matchRelatedProjects(
  article: Pick<NewsListItem, "title" | "slug" | "excerpt" | "tags">,
  projects: ProjectListItem[],
  maxCount = 3
): ProjectListItem[] {
  const haystack = `${article.title} ${article.slug} ${article.excerpt} ${article.tags
    .map((t) => t.name)
    .join(" ")}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const scored: Array<{ project: ProjectListItem; score: number }> = [];

  for (const project of projects) {
    const normTitle = project.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    const normSlug = project.slug.replace(/-/g, " ").toLowerCase();
    let score = 0;

    if (normTitle.length >= 4 && haystack.includes(normTitle)) score += 10;
    else if (normSlug.length >= 4 && haystack.includes(normSlug)) score += 8;
    else {
      // Check key region match as soft fallback
      const normRegion = project.region
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      if (normRegion && haystack.includes(normRegion)) score += 2;
    }

    if (score > 0) scored.push({ project, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const matched = scored.slice(0, maxCount).map((s) => s.project);
  if (matched.length >= maxCount) return matched;

  // Fill remaining slots with flagship projects so CTA block is always rich
  for (const p of projects) {
    if (matched.length >= maxCount) break;
    if (!matched.some((m) => m.id === p.id)) {
      matched.push(p);
    }
  }
  return matched;
}

export function formatNewsDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(d);
  } catch {
    return "";
  }
}
