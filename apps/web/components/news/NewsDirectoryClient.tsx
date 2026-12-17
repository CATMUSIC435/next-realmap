"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  X,
  Clock,
  Calendar,
  ArrowRight,
  MapPin,
  Sparkles,
  TrendingUp,
  Newspaper,
  Compass,
  Loader2,
  CheckCircle2,
  Flame,
} from "lucide-react";
import { getOptimizedThumbUrl } from "@dxmd/shared/utils";
import type { NewsCategory, NewsListItem, NewsPageResult } from "@dxmd/wp-client/news";
import type { ProjectListItem } from "@dxmd/shared/types/project";

interface NewsDirectoryClientProps {
  initialPage: NewsPageResult;
  categories: NewsCategory[];
  featuredProjects: ProjectListItem[];
  initialCategorySlug?: string;
  initialQuery?: string;
}

const SEARCH_HINTS = [
  "Fenica căn hộ TOD 4 mặt tiền...",
  "Hạ tầng Metro số 1 TP.HCM...",
  "Lãi suất mua nhà năm 2026...",
  "Diamond Boulevard Quốc lộ 13...",
  "DXMD Vietnam Top 10 Thương hiệu...",
];

const QUICK_TAGS = ["Fenica", "Metro số 1", "Căn hộ TOD", "Diamond Boulevard", "Lãi suất"];

function formatDateVi(iso: string): string {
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

export default function NewsDirectoryClient({
  initialPage,
  categories,
  featuredProjects,
  initialCategorySlug = "all",
  initialQuery = "",
}: NewsDirectoryClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategorySlug || "all");
  const [searchInput, setSearchInput] = useState<string>(initialQuery || "");
  const [debouncedQuery, setDebouncedQuery] = useState<string>(initialQuery || "");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);

  // Feed state supporting server pagination + infinite scroll
  const [posts, setPosts] = useState<NewsListItem[]>(initialPage.posts);
  const [page, setPage] = useState<number>(initialPage.page);
  const [total, setTotal] = useState<number>(initialPage.total);
  const [hasMore, setHasMore] = useState<boolean>(initialPage.hasMore);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [isFiltering, setIsFiltering] = useState<boolean>(false);

  // Always preserve initial hero + spotlight stories from page 1 unfiltered
  const heroPost = initialPage.posts[0] || null;
  const topSpotlight = initialPage.posts.slice(1, 4);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isFirstFilterMount = useRef(true);
  const activeFetchId = useRef(0);

  // Hydrate optional ?chuyen-muc= & ?q= URL params on client so /tin-tuc stays fast ISR static
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get("chuyen-muc");
    const q = sp.get("q");
    if (cat && cat !== "all") setSelectedCategory(cat);
    if (q) {
      setSearchInput(q);
      setDebouncedQuery(q.trim());
    }
  }, []);

  // Animated rotating placeholder hint
  useEffect(() => {
    if (searchInput || isSearchFocused) return;
    const timer = setInterval(() => {
      setHintIndex((prev) => (prev + 1) % SEARCH_HINTS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [searchInput, isSearchFocused]);

  // Debounce search query for smooth live server search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory),
    [categories, selectedCategory]
  );

  const isDefaultUnfiltered = selectedCategory === "all" && !debouncedQuery;

  const fetchBatch = useCallback(
    async (targetPage: number, mode: "replace" | "append") => {
      const fetchId = ++activeFetchId.current;
      if (mode === "replace") {
        setIsFiltering(true);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          per_page: "15",
        });
        if (activeCategoryObj?.id) {
          params.set("category_id", String(activeCategoryObj.id));
        }
        if (debouncedQuery) {
          params.set("q", debouncedQuery);
        }

        const res = await fetch(`/api/news?${params.toString()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as NewsPageResult;

        if (fetchId !== activeFetchId.current) return;

        setPage(data.page);
        setTotal(data.total);
        setHasMore(data.hasMore);

        if (mode === "replace") {
          setPosts(data.posts);
        } else {
          setPosts((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const next = data.posts.filter((p) => !seen.has(p.id));
            return [...prev, ...next];
          });
        }
      } catch (err) {
        console.error("Load news error:", err);
        if (fetchId === activeFetchId.current) {
          setHasMore(false);
        }
      } finally {
        if (fetchId === activeFetchId.current) {
          setIsFiltering(false);
          setIsLoadingMore(false);
        }
      }
    },
    [activeCategoryObj?.id, debouncedQuery]
  );

  // Trigger filtered fetch whenever category or debounced query changes
  useEffect(() => {
    if (isFirstFilterMount.current) {
      isFirstFilterMount.current = false;
      // If user arrived directly with URL ?chuyen-muc= or ?q=, load immediately
      if (selectedCategory !== "all" || debouncedQuery) {
        fetchBatch(1, "replace");
      }
      return;
    }

    if (selectedCategory === "all" && !debouncedQuery) {
      activeFetchId.current += 1;
      setPosts(initialPage.posts);
      setPage(initialPage.page);
      setTotal(initialPage.total);
      setHasMore(initialPage.hasMore);
      setIsFiltering(false);
      setIsLoadingMore(false);
      return;
    }

    fetchBatch(1, "replace");
  }, [selectedCategory, debouncedQuery, fetchBatch, initialPage]);

  // Automatic Infinite Scroll via IntersectionObserver
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || isLoadingMore || isFiltering) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isLoadingMore && !isFiltering) {
          fetchBatch(page + 1, "append");
        }
      },
      { rootMargin: "420px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, isFiltering, page, fetchBatch]);

  // In default unfiltered view, skip the 4 hero/spotlight stories already shown above
  const gridPosts = useMemo(
    () => (isDefaultUnfiltered ? posts.slice(4) : posts),
    [isDefaultUnfiltered, posts]
  );

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8">
      {/* Wide Editorial Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#0e1e2e] to-slate-900 text-white px-6 sm:px-10 py-7 sm:py-9 relative overflow-hidden shadow-xl">
        <div className="absolute -right-20 -top-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-24 w-80 h-80 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-semibold uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Bản tin chính thức DXMD Vietnam</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              Tin Tức Thị Trường &amp; Dự Án Bất Động Sản
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Cập nhật nhanh xu hướng hạ tầng TP.HCM – Bình Dương – Đồng Nai, phân tích căn hộ TOD, tiến độ dự án nổi bật và hoạt động từ DXMD Vietnam.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm text-center min-w-[116px]">
              <div className="text-2xl font-extrabold text-amber-300 tabular-nums">
                {initialPage.total}+
              </div>
              <div className="text-[11px] text-slate-300 font-medium">Bài viết cập nhật</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm text-center min-w-[116px]">
              <div className="text-2xl font-extrabold text-sky-300 tabular-nums">
                {categories.length}
              </div>
              <div className="text-[11px] text-slate-300 font-medium">Chuyên mục</div>
            </div>
          </div>
        </div>
      </section>

      {/* Wide Featured Hero + Top 3 Spotlight */}
      {heroPost && (
        <section aria-label="Tin tức nổi bật" className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-7">
          {/* Primary Hero Story */}
          <Link
            href={`/tin-tuc/${heroPost.slug}`}
            className="lg:col-span-7 xl:col-span-8 group relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-200 shadow-lg flex flex-col justify-end min-h-[380px] sm:min-h-[470px]"
          >
            {heroPost.image && (
              <img
                src={getOptimizedThumbUrl(heroPost.image, 1200, 82)}
                alt={heroPost.title}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

            <div className="relative z-10 p-6 sm:p-9 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                {heroPost.categories[0] && (
                  <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-bold uppercase tracking-wide text-[10px]">
                    {heroPost.categories[0].name}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateVi(heroPost.date)}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Clock className="w-3.5 h-3.5" />
                  {heroPost.readingMinutes} phút đọc
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl xl:text-3xl font-extrabold text-white leading-snug group-hover:text-amber-300 transition-colors max-w-3xl">
                {heroPost.title}
              </h2>

              <p className="text-slate-200/90 text-sm sm:text-base line-clamp-2 max-w-2xl leading-relaxed">
                {heroPost.excerpt}
              </p>

              <div className="inline-flex items-center gap-1.5 text-amber-300 font-semibold text-sm pt-1">
                <span>Đọc toàn bộ bài viết</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>

          {/* Right Column: Top 3 Fresh Headlines */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-blue-600" />
                <span>Tiêu điểm mới nhất</span>
              </h2>
              <span className="text-xs text-slate-500 font-medium">Nguồn dxmdvietnam.vn</span>
            </div>

            <div className="flex-1 flex flex-col gap-3.5">
              {topSpotlight.map((post) => (
                <Link
                  key={post.id}
                  href={`/tin-tuc/${post.slug}`}
                  className="group flex gap-3.5 p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-md transition-all flex-1 items-center"
                >
                  <div className="w-28 sm:w-36 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    {post.image ? (
                      <img
                        src={getOptimizedThumbUrl(post.image, 360, 78)}
                        alt={post.title}
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        DXMD
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      {post.categories[0] && (
                        <span className="font-bold text-blue-700 truncate max-w-[140px]">
                          {post.categories[0].name}
                        </span>
                      )}
                      <span>•</span>
                      <span>{formatDateVi(post.date)}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 leading-snug line-clamp-2 transition-colors">
                      {post.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" /> {post.readingMinutes} phút đọc
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Animated Search & Category Bar placed cleanly BELOW Featured Hero */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        aria-label="Tìm kiếm và lọc chuyên mục tin tức"
        className="rounded-3xl bg-white border border-slate-200/90 shadow-md p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Animated Search Input (type="text" avoids duplicate browser native X button) */}
          <motion.div
            animate={{
              scale: isSearchFocused ? 1.008 : 1,
              boxShadow: isSearchFocused
                ? "0 10px 30px -10px rgba(37, 99, 235, 0.25)"
                : "0 1px 2px rgba(15, 23, 42, 0.04)",
            }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className={`relative flex-1 rounded-2xl border-2 transition-colors bg-slate-50/80 ${
              isSearchFocused
                ? "border-blue-500 bg-white"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <motion.div
              animate={{
                scale: isSearchFocused ? 1.12 : 1,
                rotate: isSearchFocused ? -8 : 0,
              }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
              className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            >
              <Search
                className={`w-4.5 h-4.5 transition-colors ${
                  isSearchFocused ? "text-blue-600" : "text-slate-400"
                }`}
              />
            </motion.div>

            {/* Animated rotating placeholder overlay when empty */}
            {!searchInput && (
              <div className="absolute left-11 right-10 top-1/2 -translate-y-1/2 pointer-events-none overflow-hidden h-5 flex items-center">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={hintIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="text-sm text-slate-400 truncate block"
                  >
                    {SEARCH_HINTS[hintIndex]}
                  </motion.span>
                </AnimatePresence>
              </div>
            )}

            <input
              type="text"
              role="searchbox"
              value={searchInput}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Tìm kiếm bài viết tin tức bất động sản"
              className="w-full pl-11 pr-11 py-3.5 bg-transparent text-sm font-medium text-slate-900 focus:outline-none rounded-2xl"
            />

            <AnimatePresence>
              {searchInput && (
                <motion.button
                  key="clear-search"
                  type="button"
                  initial={{ opacity: 0, scale: 0.6, rotate: -45 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.6, rotate: 45 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setSearchInput("")}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-200/80 hover:bg-slate-900 text-slate-600 hover:text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Quick Trending Keywords */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase tracking-wide mr-1 shrink-0">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              Nổi bật:
            </span>
            {QUICK_TAGS.map((tag) => {
              const isCurrent = searchInput.toLowerCase() === tag.toLowerCase();
              return (
                <motion.button
                  key={tag}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSearchInput(isCurrent ? "" : tag)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                    isCurrent
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/50"
                  }`}
                >
                  {tag}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Animated Category Pills */}
        <div className="pt-3 border-t border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { slug: "all", name: "Tất cả", count: initialPage.total },
            ...categories.map((c) => ({ slug: c.slug, name: c.name, count: c.count })),
          ].map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`relative px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  active ? "text-white" : "text-slate-600 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/70"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNewsCatPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-slate-900 shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {cat.name}
                  <span className={`ml-1.5 text-[10px] ${active ? "text-amber-300" : "text-slate-400"}`}>
                    ({cat.count})
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Main Content Grid (Wide 3-column on xl) + Sticky RealMap Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-9 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {selectedCategory === "all"
                ? debouncedQuery
                  ? `Kết quả tìm kiếm "${debouncedQuery}"`
                  : "Tin tức mới cập nhật"
                : activeCategoryObj?.name || "Chuyên mục"}
            </h2>
            <span className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-2xs">
              {isFiltering ? "Đang tải..." : `${total} bài viết`}
            </span>
          </div>

          {/* Filtering Skeleton */}
          {isFiltering ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl overflow-hidden bg-white border border-slate-200 animate-pulse"
                >
                  <div className="aspect-[16/10] bg-slate-200" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-1/3 bg-slate-200 rounded" />
                    <div className="h-4 w-5/6 bg-slate-200 rounded" />
                    <div className="h-4 w-2/3 bg-slate-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : gridPosts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl bg-white border border-slate-200 p-12 text-center space-y-3"
            >
              <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-base font-bold text-slate-800">Không tìm thấy bài viết phù hợp</p>
              <p className="text-sm text-slate-500">
                Thử từ khóa ngắn hơn hoặc chuyển sang chuyên mục khác.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchInput("");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Xem tất cả tin tức
              </button>
            </motion.div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {gridPosts.map((post, idx) => (
                  <motion.article
                    key={post.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, delay: Math.min((idx % 9) * 0.04, 0.28) }}
                    className="group rounded-2xl overflow-hidden bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col"
                  >
                    <Link
                      href={`/tin-tuc/${post.slug}`}
                      className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 block"
                    >
                      {post.image ? (
                        <img
                          src={getOptimizedThumbUrl(post.image, 600, 76)}
                          alt={post.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                          DXMD Vietnam
                        </div>
                      )}
                      {post.categories[0] && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-bold">
                          {post.categories[0].name}
                        </span>
                      )}
                    </Link>

                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDateVi(post.date)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {post.readingMinutes} phút đọc
                          </span>
                        </div>
                        <Link href={`/tin-tuc/${post.slug}`}>
                          <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 leading-snug line-clamp-2 transition-colors">
                            {post.title}
                          </h3>
                        </Link>
                        <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>

                      <Link
                        href={`/tin-tuc/${post.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-800 pt-2 border-t border-slate-100"
                      >
                        <span>Đọc tiếp</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </div>
                  </motion.article>
                ))}
              </div>

              {/* Infinite Scroll Auto-Load Sentinel + Shimmer Loading Cards */}
              <div ref={sentinelRef} className="pt-4">
                {isLoadingMore && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl overflow-hidden bg-white border border-slate-200 animate-pulse"
                        >
                          <div className="aspect-[16/10] bg-slate-200" />
                          <div className="p-5 space-y-2.5">
                            <div className="h-3 w-1/3 bg-slate-200 rounded" />
                            <div className="h-4 w-5/6 bg-slate-200 rounded" />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-2 text-xs font-semibold text-blue-700 py-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang tự động tải thêm tin tức mới...</span>
                    </div>
                  </div>
                )}

                {!isLoadingMore && !hasMore && gridPosts.length > 0 && (
                  <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-500 py-4 border-t border-slate-200/70">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Đã hiển thị toàn bộ {total} bài viết</span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky Sidebar: RealMap 3D Projects + Campaign Avatar Widget */}
        <aside className="lg:col-span-3 space-y-6 lg:sticky lg:top-20">
          <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600" />
                <span>Dự án Bản đồ 3D</span>
              </h2>
              <Link href="/" className="text-xs font-bold text-blue-600 hover:underline">
                Mở bản đồ
              </Link>
            </div>

            <div className="space-y-3">
              {featuredProjects.slice(0, 6).map((project) => (
                <Link
                  key={project.id}
                  href={`/du-an/${project.slug}`}
                  className="group flex items-center gap-3 p-2 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all"
                >
                  <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <img
                      src={getOptimizedThumbUrl(project.image, 160, 74)}
                      alt={project.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 truncate transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 truncate mt-0.5">
                      <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                      <span>{project.region}</span>
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#0e1e2e] to-slate-900 text-white p-6 shadow-lg border border-slate-800 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Tiện ích cộng đồng</span>
            </div>
            <h3 className="text-lg font-extrabold leading-snug">
              Tạo Avatar Chiến Dịch DXMD Vietnam
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Ghép khung sự kiện VARS Awards, Fenica, A&amp;T Saigon Riverside chỉ trong 10 giây và tải ảnh sắc nét 1080×1080px.
            </p>
            <Link
              href="/avatar"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors"
            >
              <span>Tạo Avatar ngay</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
