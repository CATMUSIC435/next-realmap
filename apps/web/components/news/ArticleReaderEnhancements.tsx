"use client";

import { useEffect, useState } from "react";
import { Check, Facebook, Link2, List, Share2, ChevronDown, ChevronUp } from "lucide-react";
import type { NewsTocItem } from "@dxmd/wp-client/news";

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const scrollTop = el.scrollTop || document.body.scrollTop;
      const scrollHeight = el.scrollHeight - el.clientHeight;
      if (scrollHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-1 z-50 bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-gradient-to-r from-blue-600 via-sky-500 to-amber-400 transition-[width] duration-100"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function ArticleShareBar({ title, canonicalUrl }: { title: string; canonicalUrl: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url: canonicalUrl });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopy();
  };

  return (
    <div className="flex items-center gap-2">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white text-xs font-semibold transition-colors"
        title="Chia sẻ lên Facebook"
      >
        <Facebook className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Facebook</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white text-xs font-semibold transition-colors"
        title="Sao chép liên kết"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
        <span>{copied ? "Đã chép" : "Chép link"}</span>
      </button>
      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex sm:hidden items-center justify-center p-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white transition-colors"
        aria-label="Chia sẻ bài viết"
      >
        <Share2 className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ArticleToc({
  items,
  variant = "desktop",
}: {
  items: NewsTocItem[];
  variant?: "desktop" | "mobile";
}) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id || "");
  const [openMobile, setOpenMobile] = useState(false);

  useEffect(() => {
    if (items.length === 0) return;
    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  if (variant === "mobile") {
    return (
      <div className="lg:hidden rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden mb-6">
        <button
          type="button"
          onClick={() => setOpenMobile((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-800"
        >
          <span className="inline-flex items-center gap-2">
            <List className="w-4 h-4 text-blue-600" />
            Mục lục bài viết ({items.length})
          </span>
          {openMobile ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {openMobile && (
          <nav aria-label="Mục lục bài viết" className="px-4 pb-4 border-t border-slate-200/80 pt-3">
            <ul className="space-y-2 text-xs">
              {items.map((item) => (
                <li key={item.id} className={item.level === 3 ? "pl-4" : ""}>
                  <a
                    href={`#${item.id}`}
                    onClick={() => setOpenMobile(false)}
                    className="text-slate-600 hover:text-blue-700 leading-snug block"
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm">
      <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-2 mb-3.5 pb-2.5 border-b border-slate-100">
        <List className="w-4 h-4 text-blue-600" />
        <span>Mục lục bài viết</span>
      </h2>
      <nav aria-label="Mục lục bài viết">
        <ul className="space-y-2 text-xs max-h-[45vh] overflow-y-auto pr-1">
          {items.map((item) => {
            const active = activeId === item.id;
            return (
              <li key={item.id} className={item.level === 3 ? "pl-3.5" : ""}>
                <a
                  href={`#${item.id}`}
                  className={`block py-1 pl-2.5 border-l-2 leading-snug transition-colors ${
                    active
                      ? "border-blue-600 text-blue-700 font-bold"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
                  }`}
                >
                  {item.text}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
