"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogTitle } from "@dxmd/ui/dialog";
import { DEFAULT_PROJECT_IMAGE, slugify } from "@dxmd/shared/utils";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@dxmd/ui/carousel";
import {
  ExternalLink,
  Image as ImageIcon,
  Calendar as CalendarIcon,
  MapPin as MapPinIcon,
  Play,
} from "lucide-react";
import type { ProjectDetail, ProjectEvent } from "@dxmd/shared/types/project";

interface SingleProjectVideoSheetProps {
  slug: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  projectData?: ProjectDetail;
}

interface LinkPreviewData {
  title?: string;
  image?: string;
  description?: string;
}

interface NormalizedYoutubeItem {
  id: string;
  title?: string;
  thumbnail?: string;
}

const linkPreviewCache = new Map<string, LinkPreviewData>();

function LiteYoutubeEmbed({
  item,
  index,
}: {
  item: NormalizedYoutubeItem;
  index: number;
}) {
  const [activated, setActivated] = useState(false);

  if (activated) {
    return (
      <div className="flex flex-col gap-2">
        <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-black aspect-video relative">
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube.com/embed/${item.id}?autoplay=1&rel=0`}
            title={item.title || `YouTube video player ${index + 1}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
        {item.title && (
          <p className="text-xs sm:text-sm font-semibold text-gray-800 line-clamp-2 px-1">
            {item.title}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setActivated(true)}
        className="rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-black aspect-video relative group w-full block cursor-pointer"
        aria-label={item.title || `Phát video YouTube ${index + 1}`}
      >
        <img
          src={item.thumbnail || `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`}
          alt={item.title || `Thumbnail video YouTube ${index + 1}`}
          loading="lazy"
          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
        />
        <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors flex items-center justify-center">
          <div className="w-16 h-11 rounded-2xl bg-red-600 group-hover:bg-red-700 text-white shadow-2xl flex items-center justify-center transition-transform group-hover:scale-110">
            <Play className="w-6 h-6 fill-current ml-0.5" />
          </div>
        </div>
      </button>
      {item.title && (
        <p className="text-xs sm:text-sm font-semibold text-gray-800 line-clamp-2 px-1">
          {item.title}
        </p>
      )}
    </div>
  );
}

function LiteTiktokEmbed({ videoId, index }: { videoId: string; index: number }) {
  const [activated, setActivated] = useState(index === 0);

  return (
    <div className="rounded-2xl overflow-hidden shadow-xl border border-gray-200 bg-gray-50 flex justify-center w-full h-[540px] sm:h-[680px]">
      {activated ? (
        <iframe
          className="w-full h-full max-w-[420px]"
          src={`https://www.tiktok.com/embed/v2/${videoId}`}
          allow="encrypted-media;"
          loading="lazy"
          title={`TikTok video ${index + 1}`}
        />
      ) : (
        <button
          type="button"
          onClick={() => setActivated(true)}
          className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-gray-900 to-black text-white p-6 group cursor-pointer"
        >
          <div className="w-16 h-16 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center transition-transform group-hover:scale-110">
            <Play className="w-7 h-7 fill-current ml-0.5" />
          </div>
          <span className="font-bold text-sm">Nhấn để tải video TikTok #{index + 1}</span>
          <span className="text-xs text-white/60">Tải theo nhu cầu để giữ trang mượt</span>
        </button>
      )}
    </div>
  );
}

function NewsCard({
  link,
  idx,
  getNewsTitle,
}: {
  link: string;
  idx: number;
  getNewsTitle: (url: string, idx: number) => string;
}) {
  const validLink = link.startsWith("http") ? link : `https://${link}`;
  let domain = "tin-tuc";
  try {
    domain = new URL(validLink).hostname.replace("www.", "");
  } catch {
    domain = "tin-tuc";
  }

  const cached = linkPreviewCache.get(validLink) || null;
  const [data, setData] = useState<LinkPreviewData | null>(cached);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    if (linkPreviewCache.has(validLink)) {
      setData(linkPreviewCache.get(validLink) || null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchLinkPreview = async () => {
      try {
        const res = await fetch(`/api/link-preview?url=${encodeURIComponent(validLink)}`);
        const result = await res.json();
        if (!cancelled && result && !result.error) {
          linkPreviewCache.set(validLink, result);
          setData(result);
        }
      } catch (err) {
        console.error("Lỗi tải thông tin bài báo:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchLinkPreview();
    return () => {
      cancelled = true;
    };
  }, [validLink]);

  const displayTitle = data?.title || getNewsTitle(validLink, idx);

  return (
    <a
      href={validLink}
      target="_blank"
      rel="noopener noreferrer"
      className="flex flex-col rounded-2xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-lg hover:border-blue-300 transition-all group bg-white h-full"
    >
      <div className="relative w-full aspect-[16/9] bg-gray-50 flex items-center justify-center overflow-hidden border-b border-gray-100">
        {loading ? (
          <div className="animate-pulse bg-gray-200 w-full h-full" />
        ) : data?.image ? (
          <img
            src={data.image}
            alt={displayTitle}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        ) : (
          <div className="w-full h-full bg-blue-50/50 flex flex-col items-center justify-center text-blue-300 gap-2">
            <ImageIcon className="w-10 h-10" />
            <span className="text-xs font-semibold uppercase">{domain}</span>
          </div>
        )}
      </div>
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <span className="text-[10px] sm:text-xs font-bold text-blue-600 uppercase tracking-widest mb-2 flex items-center gap-1">
          <ExternalLink className="w-3 h-3" />
          {domain}
        </span>
        <h3
          className="text-gray-900 font-bold text-base sm:text-[17px] leading-snug group-hover:text-blue-700 line-clamp-2"
          title={displayTitle}
        >
          {displayTitle}
        </h3>
        {data?.description && (
          <p className="text-gray-500 text-sm mt-3 line-clamp-2 leading-relaxed">
            {data.description}
          </p>
        )}
      </div>
    </a>
  );
}

function EventCard({
  event,
  index,
  projectSlug,
}: {
  event: ProjectEvent;
  index: number;
  projectSlug: string;
}) {
  const bgImg = event.banner_event?.url || DEFAULT_PROJECT_IMAGE;
  const eventTitle = event.name_event || `Sự kiện ${index + 1}`;
  const internalEventHref = projectSlug
    ? `/du-an/${projectSlug}/${slugify(eventTitle)}`
    : null;
  const externalMapHref = event.location_events
    ? `https://www.google.com/maps/search/?api=1&query=${event.location_events.replace(/\s/g, "")}`
    : "#";

  return (
    <div className="flex flex-col rounded-2xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-lg hover:border-blue-300 transition-all group bg-white h-full relative">
      <div className="relative w-full aspect-[16/9] bg-gray-100 flex items-center justify-center overflow-hidden border-b border-gray-100">
        <img
          src={bgImg}
          alt={eventTitle}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
      </div>
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        {event.time_event && (
          <span className="text-[10px] sm:text-xs font-bold text-rose-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <CalendarIcon className="w-3.5 h-3.5" />
            {event.time_event}
          </span>
        )}
        <h3 className="text-gray-900 font-bold text-base sm:text-lg leading-snug group-hover:text-blue-700">
          {eventTitle}
        </h3>
        {event.description_event && (
          <p className="text-gray-500 text-sm mt-3 line-clamp-3 leading-relaxed flex-1">
            {event.description_event}
          </p>
        )}
        {internalEventHref ? (
          <Link
            href={internalEventHref}
            className="mt-4 flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-200 text-gray-700 hover:text-blue-700 text-xs sm:text-sm font-semibold rounded-lg transition-colors w-full"
            title="Xem Bản đồ Sự kiện"
          >
            <MapPinIcon className="w-4 h-4 text-blue-600" />
            Bản Đồ Chỉ Đường
          </Link>
        ) : (
          <a
            href={externalMapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs sm:text-sm font-semibold rounded-lg transition-colors w-full"
          >
            <MapPinIcon className="w-4 h-4 text-blue-600" />
            Địa Điểm Tổ Chức
          </a>
        )}
      </div>
    </div>
  );
}

const SingleProjectVideoSheet = ({
  slug,
  isOpen,
  onOpenChange,
  projectData,
}: SingleProjectVideoSheetProps) => {
  const acf = projectData?.acf || {};

  const getYoutubeId = (url: string) => {
    if (!url) return null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(url.trim())) return url.trim();
    const match = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([^&?\n/]+)/
    );
    return match ? match[1] : null;
  };

  const getTiktokId = (url: string) => {
    if (!url) return null;
    const match = url.match(/video\/(\d+)/);
    return match ? match[1] : null;
  };

  const parseLinks = (data: unknown): Array<string | { url?: string; link?: string }> => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (typeof data === "string") {
      return data
        .split(/[\n,]+/)
        .map((url) => url.trim())
        .filter(Boolean);
    }
    return [];
  };

  // Merge both `acf.tv_video` (24/34 projects with custom thumbnails & titles) AND `acf.video_youtube`
  const ytVideos = useMemo<NormalizedYoutubeItem[]>(() => {
    const seen = new Set<string>();
    const items: NormalizedYoutubeItem[] = [];

    if (Array.isArray(acf.tv_video)) {
      for (const v of acf.tv_video) {
        const raw = v.id_youtube || v.url || v.link || "";
        const id = getYoutubeId(raw);
        if (id && !seen.has(id)) {
          seen.add(id);
          items.push({ id, title: v.title, thumbnail: v.img });
        }
      }
    }

    for (const rawItem of parseLinks(acf.video_youtube)) {
      const urlString =
        typeof rawItem === "string" ? rawItem : rawItem.url || rawItem.link || "";
      const id = getYoutubeId(urlString);
      if (id && !seen.has(id)) {
        seen.add(id);
        items.push({ id });
      }
    }

    return items;
  }, [acf.tv_video, acf.video_youtube]);

  const ttVideos = parseLinks(acf.video_tiktok);
  const newsLinks = parseLinks(acf.tin_tuc)
    .map((x) => (typeof x === "string" ? x : x.url || x.link || ""))
    .filter(Boolean);
  const fbLinks = parseLinks(acf.facebook_post)
    .map((x) => (typeof x === "string" ? x : x.url || x.link || ""))
    .filter(Boolean);
  const eventsData = projectData?.events || acf?.events || [];

  const navTabs = [
    { id: "video", label: "Video Review", count: ytVideos.length + ttVideos.length },
    { id: "news", label: "Tin tức", count: newsLinks.length },
    { id: "facebook", label: "Facebook Post", count: fbLinks.length },
  ];
  if (eventsData.length > 0) {
    navTabs.push({ id: "events", label: "Sự kiện", count: eventsData.length });
  }

  const firstAvailableTab = navTabs.find((t) => t.count > 0)?.id || "video";
  const [activeTab, setActiveTab] = useState(firstAvailableTab);

  useEffect(() => {
    if (isOpen) setActiveTab(firstAvailableTab);
  }, [isOpen, firstAvailableTab]);

  const getNewsTitle = (url: string, index: number) => {
    try {
      const urlObj = new URL(url.startsWith("http") ? url : `https://${url}`);
      const domain = urlObj.hostname.replace("www.", "");
      const pathSegments = urlObj.pathname.split("/").filter(Boolean);
      let lastSegment = pathSegments[pathSegments.length - 1] || "";
      lastSegment = lastSegment.replace(/\.html?|\.php|\.chn|\.htm/g, "").replace(/-/g, " ");
      if (lastSegment) {
        lastSegment = lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1);
      }
      return lastSegment
        ? `${domain}: ${lastSegment.substring(0, 70)}...`
        : `Tin tức từ ${domain}`;
    } catch {
      return `Bài báo tham khảo số ${index + 1}`;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="w-[98vw] sm:w-[94vw] max-w-[1200px] h-[92vh] max-h-[1200px] overflow-y-auto overflow-x-hidden no-scrollbar font-sans border border-gray-200 shadow-2xl p-0 bg-white sm:rounded-2xl flex flex-col gap-0 outline-none"
      >
        <DialogTitle className="sr-only">Thư viện truyền thông dự án</DialogTitle>

        <div className="flex flex-col flex-1 bg-white relative pb-12 rounded-t-2xl">
          <div className="sticky top-0 z-[100] bg-white/95 backdrop-blur-xl border-b border-gray-200 pt-12 sm:pt-10 pb-0 px-5 sm:px-6 shadow-sm flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Thư Viện Truyền Thông
                </h2>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <p className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-widest">
                    {projectData?.title || slug}
                  </p>
                  {projectData?.website && (
                    <a
                      href={projectData.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 text-[10px] sm:text-xs font-bold uppercase rounded-full transition-all"
                    >
                      Web Dự án <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar">
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`pb-3 text-sm sm:text-base font-bold transition-all duration-200 uppercase tracking-wider relative whitespace-nowrap outline-none flex items-center gap-1.5 ${
                      isActive ? "text-blue-600" : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    {tab.label}
                    {tab.count > 0 && (
                      <span
                        className={`text-[10px] min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full font-bold ${
                          isActive
                            ? "bg-blue-100 text-blue-600"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 w-full h-[3px] bg-blue-600 rounded-t-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 bg-white">
            <div className="p-5 sm:p-10 w-full animate-in fade-in slide-in-from-bottom-3 duration-300">
              {activeTab === "video" && (
                <>
                  {ytVideos.length === 0 && ttVideos.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center text-center px-4">
                      <h3 className="text-lg font-bold text-gray-800 mb-2">
                        Chưa có Video đánh giá
                      </h3>
                      <p className="text-gray-500 max-w-sm text-sm">
                        Quản trị viên đang cập nhật các video review cho dự án này.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-12">
                      {ytVideos.length > 0 && (
                        <div className="space-y-5">
                          <h3 className="text-lg sm:text-xl font-bold text-gray-800 tracking-tight flex items-center gap-2.5">
                            <span className="w-2.5 h-6 rounded-full bg-red-600 inline-block" />
                            Video YouTube ({ytVideos.length})
                          </h3>

                          <Carousel
                            opts={{ align: "start", loop: false }}
                            className="w-full relative px-0 sm:px-12"
                          >
                            <CarouselContent className="ml-0 sm:-ml-4 px-1 sm:px-0">
                              {ytVideos.map((item, idx) => (
                                <CarouselItem
                                  key={`yt-${item.id}`}
                                  className="pl-3 sm:pl-4 basis-[92%] md:basis-1/2"
                                >
                                  <LiteYoutubeEmbed item={item} index={idx} />
                                </CarouselItem>
                              ))}
                            </CarouselContent>
                            <div className="flex justify-center gap-4 mt-5 sm:mt-0 sm:absolute sm:top-1/2 sm:-translate-y-1/2 sm:w-full sm:left-0 sm:right-0 sm:justify-between pointer-events-none px-0 sm:px-2">
                              <CarouselPrevious className="pointer-events-auto static sm:absolute shrink-0 left-0 translate-y-0 sm:-translate-y-1/2 translate-x-0 h-11 w-11 bg-white text-gray-800 shadow-md border border-gray-200 hover:bg-red-50 hover:text-red-600" />
                              <CarouselNext className="pointer-events-auto static sm:absolute shrink-0 right-0 translate-y-0 sm:-translate-y-1/2 translate-x-0 h-11 w-11 bg-white text-gray-800 shadow-md border border-gray-200 hover:bg-red-50 hover:text-red-600" />
                            </div>
                          </Carousel>
                        </div>
                      )}

                      {ttVideos.length > 0 && (
                        <div className="space-y-5">
                          <h3 className="text-lg sm:text-xl font-bold text-gray-800 tracking-tight flex items-center gap-2.5">
                            <span className="w-2.5 h-6 rounded-full bg-gray-900 inline-block" />
                            Review ngắn từ TikTok
                          </h3>

                          <Carousel
                            opts={{ align: "start", loop: false }}
                            className="w-full relative px-0 sm:px-12"
                          >
                            <CarouselContent className="ml-0 sm:-ml-4 px-1 sm:px-0">
                              {ttVideos.map((item, idx) => {
                                const urlString =
                                  typeof item === "string" ? item : item.url || item.link || "";
                                const id = getTiktokId(urlString);
                                if (!id) return null;
                                return (
                                  <CarouselItem
                                    key={`tt-${idx}`}
                                    className="pl-3 sm:pl-4 basis-[90%] sm:basis-1/2"
                                  >
                                    <LiteTiktokEmbed videoId={id} index={idx} />
                                  </CarouselItem>
                                );
                              })}
                            </CarouselContent>
                            <div className="flex justify-center gap-4 mt-5 sm:mt-0 sm:absolute sm:top-1/2 sm:-translate-y-1/2 sm:w-full sm:left-0 sm:right-0 sm:justify-between pointer-events-none px-0 sm:px-2">
                              <CarouselPrevious className="pointer-events-auto static sm:absolute shrink-0 left-0 translate-y-0 sm:-translate-y-1/2 translate-x-0 h-11 w-11 bg-white text-gray-800 shadow-md border border-gray-200 hover:bg-gray-100" />
                              <CarouselNext className="pointer-events-auto static sm:absolute shrink-0 right-0 translate-y-0 sm:-translate-y-1/2 translate-x-0 h-11 w-11 bg-white text-gray-800 shadow-md border border-gray-200 hover:bg-gray-100" />
                            </div>
                          </Carousel>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {activeTab === "news" && (
                <div>
                  {newsLinks.length === 0 ? (
                    <div className="py-20 text-center">
                      <h3 className="text-lg font-bold text-gray-800 mb-2">Chưa có tin tức</h3>
                      <p className="text-gray-500 text-sm">
                        Dự án này chưa được cập nhật bài báo nào.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 items-stretch">
                      {newsLinks.map((link, idx) => (
                        <NewsCard
                          key={link}
                          link={link}
                          idx={idx}
                          getNewsTitle={getNewsTitle}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "facebook" && (
                <div className="flex flex-col items-center">
                  {fbLinks.length === 0 ? (
                    <div className="py-20 text-center">
                      <h3 className="text-lg font-bold text-gray-800 mb-2">
                        Chưa có bài đăng Facebook
                      </h3>
                      <p className="text-gray-500 text-sm">
                        Dự án này chưa được cập nhật chiến dịch mạng xã hội.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full place-items-center">
                      {fbLinks.map((inputStr, idx) => {
                        let iframeSrc: string | null = null;
                        const srcMatch = inputStr.match(/src=["'](.*?)["']/i);
                        if (srcMatch) {
                          const candidate = srcMatch[1].replace(/&amp;/g, "&").trim();
                          try {
                            const parsed = new URL(candidate);
                            if (
                              parsed.protocol === "https:" &&
                              (parsed.hostname === "www.facebook.com" ||
                                parsed.hostname === "web.facebook.com") &&
                              parsed.pathname.startsWith("/plugins/")
                            ) {
                              iframeSrc = parsed.toString();
                            }
                          } catch {
                            iframeSrc = null;
                          }
                        } else {
                          const validLink = inputStr.startsWith("http")
                            ? inputStr
                            : `https://${inputStr}`;
                          if (/^https?:\/\/(www\.|m\.|web\.)?(facebook\.com|fb\.watch)\//i.test(validLink)) {
                            iframeSrc = `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(validLink)}&show_text=true&width=500`;
                          }
                        }

                        if (!iframeSrc) return null;

                        return (
                          <div
                            key={idx}
                            className="w-full max-w-[500px] overflow-hidden rounded-xl border border-gray-200 shadow-sm bg-white flex justify-center"
                          >
                            <iframe
                              src={iframeSrc}
                              width="500"
                              height="600"
                              style={{
                                border: "none",
                                overflow: "hidden",
                                width: "100%",
                                minHeight: "480px",
                              }}
                              scrolling="no"
                              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                              loading="lazy"
                              title={`Facebook Post ${idx + 1}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "events" && eventsData.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch">
                  {eventsData.map((evt, idx) => (
                    <EventCard key={idx} event={evt} index={idx} projectSlug={slug} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default React.memo(SingleProjectVideoSheet);
