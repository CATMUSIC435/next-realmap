"use client";
import React, { useMemo, useState } from "react";
import { Sheet, SheetContent, SheetTitle } from "@dxmd/ui/sheet";
import { Dialog, DialogContent, DialogTitle } from "@dxmd/ui/dialog";
import Image from "next/image";
import {
  MapPin,
  ExternalLink,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  X,
  Phone,
  HelpCircle,
} from "lucide-react";
import { DEFAULT_HOTLINE, DEFAULT_PROJECT_IMAGE, sanitizePhoneHref } from "@dxmd/shared/utils";
import { buildProjectFaqs } from "@dxmd/seo";
import NearbyAmenitiesPanel from "./NearbyAmenitiesPanel";
import type { NearbyAmenityItem } from "@/app/api/nearby-amenities/route";
import type { ProjectDetail } from "@dxmd/shared/types/project";

interface SingleProjectInfoSheetProps {
  projectData: ProjectDetail;
  lat: number;
  lng: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onFocusAmenityOnMap?: (amenity: NearbyAmenityItem) => void;
}

interface LightboxImage {
  src: string;
  caption?: string;
}

const SingleProjectInfoSheet = ({
  projectData,
  lat,
  lng,
  isOpen,
  onOpenChange,
  onFocusAmenityOnMap,
}: SingleProjectInfoSheetProps) => {
  const tabResetKey = `${projectData.id}-${isOpen}`;
  const [tabState, setTabState] = useState<{ key: string; tab: string }>({
    key: tabResetKey,
    tab: "tong-quan",
  });
  const activeTab = tabState.key === tabResetKey ? tabState.tab : "tong-quan";
  const setActiveTab = (tab: string) => setTabState({ key: tabResetKey, tab });
  const [lightboxImages, setLightboxImages] = useState<LightboxImage[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const acf = useMemo(() => projectData.acf || {}, [projectData.acf]);
  const faqs = useMemo(
    () => buildProjectFaqs(projectData, { lat, lng }),
    [projectData, lat, lng]
  );

  const tabs = useMemo(() => {
    const list = [{ id: "tong-quan", label: "Tổng quan" }];
    if (acf.vt_img || acf.vt_content || acf.vt_title) {
      list.push({ id: "vi-tri", label: "Vị trí" });
    }
    list.push({ id: "xung-quanh", label: "Xung quanh" });
    if (acf.ti_desc || (Array.isArray(acf.ti_list) && acf.ti_list.length > 0)) {
      list.push({ id: "tien-ich", label: "Tiện ích nội khu" });
    }
    if (acf.mb_img || acf.mb_content) {
      list.push({ id: "mat-bang", label: "Mặt bằng" });
    }
    if (acf.sp_desc || (Array.isArray(acf.sp_list) && acf.sp_list.length > 0)) {
      list.push({ id: "san-pham", label: "Thiết kế" });
    }
    if (Array.isArray(acf.tv_imgs) && acf.tv_imgs.length > 0) {
      list.push({ id: "thu-vien", label: "Thư viện ảnh" });
    }
    list.push({ id: "lien-he", label: "Liên hệ & FAQ" });
    return list;
  }, [acf]);

  const openLightbox = (images: LightboxImage[], index = 0) => {
    setLightboxImages(images);
    setLightboxIndex(index);
  };

  const closeLightbox = () => setLightboxIndex(null);

  const goPrev = () => {
    if (lightboxIndex === null || lightboxImages.length <= 1) return;
    setLightboxIndex((lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length);
  };

  const goNext = () => {
    if (lightboxIndex === null || lightboxImages.length <= 1) return;
    setLightboxIndex((lightboxIndex + 1) % lightboxImages.length);
  };

  const htmlProseClasses =
    "prose max-w-none prose-sm sm:prose-base prose-headings:font-bold prose-headings:text-gray-900 prose-img:w-full prose-img:h-auto prose-img:rounded-xl prose-a:text-blue-600 prose-p:break-words text-gray-700 text-justify leading-relaxed sm:leading-loose";

  const activeLightbox = lightboxIndex !== null ? lightboxImages[lightboxIndex] : null;
  const telHref = sanitizePhoneHref(projectData.phone || DEFAULT_HOTLINE);

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-[700px] md:max-w-[800px] lg:max-w-[900px] overflow-y-auto overflow-x-hidden no-scrollbar font-sans border-l border-gray-200 shadow-2xl p-0 bg-white"
        >
          <SheetTitle className="sr-only">Chi tiết dự án {projectData.title}</SheetTitle>

          <div className="flex flex-col min-h-full bg-white relative pb-12">
            {/* Header Sticky - Tabs Navigation */}
            <div className="sticky top-0 z-[100] bg-white/95 backdrop-blur-xl border-b border-gray-200 pt-12 sm:pt-11 px-4 sm:px-6 shadow-sm">
              <div className="flex items-end gap-5 sm:gap-7 overflow-x-auto no-scrollbar overscroll-contain touch-pan-x snap-x snap-mandatory">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`whitespace-nowrap px-1 pb-3 text-[13px] sm:text-[15px] font-bold transition-all duration-200 uppercase tracking-wider relative outline-none snap-center ${
                        isActive ? "text-blue-600" : "text-gray-500 hover:text-gray-900"
                      }`}
                    >
                      {tab.label}
                      {isActive && (
                        <span className="absolute bottom-0 left-0 w-full h-[3px] bg-blue-600 rounded-t-full" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content Container */}
            <div className="flex-1 bg-white">
              {/* TAB: TỔNG QUAN */}
              {activeTab === "tong-quan" && (
                <div className="animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="relative w-full aspect-video sm:aspect-[21/9] bg-gray-100">
                    <Image
                      src={acf.banner_img || acf.logo || DEFAULT_PROJECT_IMAGE}
                      alt={projectData.title || "Dự án"}
                      fill
                      sizes="(max-width: 1024px) 100vw, 900px"
                      priority
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 flex flex-col items-start px-1">
                      {acf.logo_white && (
                        <div className="relative h-12 sm:h-14 w-36 sm:w-40 mb-2.5">
                          <Image
                            src={acf.logo_white}
                            alt="Logo"
                            fill
                            sizes="160px"
                            className="object-contain object-left drop-shadow-lg"
                          />
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-3 mb-1.5">
                        <h2 className="text-2xl sm:text-4xl font-bold text-white shadow-sm text-left">
                          {acf.tq_title || projectData.title}
                        </h2>
                        {projectData.website && (
                          <a
                            href={projectData.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white border border-white/30 text-[10px] sm:text-xs font-bold uppercase rounded-full transition-all shadow-lg"
                          >
                            Web Dự Án
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {(acf.tq_title_sub || projectData.slogan) && (
                        <p className="text-sm sm:text-base text-yellow-400 font-semibold mb-2 drop-shadow-md tracking-wider uppercase">
                          {acf.tq_title_sub || projectData.slogan}
                        </p>
                      )}
                      <p className="text-xs sm:text-sm text-gray-200 flex items-center gap-1.5 opacity-95 drop-shadow-md">
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span>
                          {projectData.location} ({projectData.region})
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 flex flex-col gap-8 max-w-[820px] mx-auto">
                    {Array.isArray(acf.tq_list) && acf.tq_list.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {acf.tq_list.map((item, idx) => (
                          <div
                            key={idx}
                            className="bg-blue-50/40 p-4 sm:p-5 rounded-2xl border border-blue-100/70 flex items-start gap-3 hover:bg-blue-50/80 transition-colors"
                          >
                            <div className="p-2 bg-white rounded-xl shadow-sm border border-blue-100/50 shrink-0">
                              {item.img ? (
                                <img
                                  src={item.img}
                                  alt={item.title || ""}
                                  loading="lazy"
                                  className="w-5 h-5 object-contain opacity-75"
                                />
                              ) : (
                                <div className="w-5 h-5 bg-blue-100 rounded-full" />
                              )}
                            </div>
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[11px] font-semibold text-blue-600/80 uppercase tracking-wider">
                                {item.title}
                              </span>
                              <span className="font-semibold text-gray-900 text-sm leading-relaxed">
                                {item.desc}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-5">
                      {acf.gt_desc && (
                        <p className="text-sm sm:text-base leading-loose text-justify whitespace-pre-line text-gray-700">
                          {acf.gt_desc}
                        </p>
                      )}

                      {acf.tq_content && (
                        <div
                          className={htmlProseClasses}
                          dangerouslySetInnerHTML={{ __html: acf.tq_content }}
                        />
                      )}

                      {!acf.gt_desc && !acf.tq_content && projectData.excerptHtml && (
                        <div
                          className={htmlProseClasses}
                          dangerouslySetInnerHTML={{ __html: projectData.excerptHtml }}
                        />
                      )}

                      {projectData.contentHtml && (
                        <div
                          className={htmlProseClasses}
                          dangerouslySetInnerHTML={{ __html: projectData.contentHtml }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: VỊ TRÍ */}
              {activeTab === "vi-tri" && (
                <div className="p-6 sm:p-8 max-w-[820px] mx-auto animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="mb-6 border-l-4 border-blue-600 pl-4">
                    <h2 className="text-2xl font-bold text-gray-900">
                      {acf.vt_title || "Vị Trí Dự Án"}
                    </h2>
                    {acf.vt_title_sub && (
                      <p className="text-blue-600 font-semibold mt-1 uppercase text-sm">
                        {acf.vt_title_sub}
                      </p>
                    )}
                  </div>

                  {acf.vt_img && (
                    <button
                      type="button"
                      onClick={() =>
                        openLightbox([
                          { src: acf.vt_img!, caption: acf.vt_title || "Bản đồ vị trí" },
                        ])
                      }
                      className="group relative w-full aspect-video rounded-3xl overflow-hidden shadow-xl mb-8 border border-gray-100 block text-left cursor-zoom-in"
                    >
                      <Image
                        src={acf.vt_img}
                        alt="Vị trí"
                        fill
                        sizes="(max-width: 1024px) 100vw, 820px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-3 right-3 bg-black/65 text-white text-xs font-semibold px-3 py-1.5 rounded-full backdrop-blur-sm flex items-center gap-1.5">
                        <ZoomIn className="w-3.5 h-3.5" /> Phóng to
                      </span>
                    </button>
                  )}

                  {acf.vt_content && (
                    <div
                      className={htmlProseClasses}
                      dangerouslySetInnerHTML={{ __html: acf.vt_content }}
                    />
                  )}
                </div>
              )}

              {/* TAB: TIỆN ÍCH XUNG QUANH */}
              {activeTab === "xung-quanh" && (
                <NearbyAmenitiesPanel
                  projectTitle={projectData.title}
                  lat={lat}
                  lng={lng}
                  onFocusOnMap={(amenity) => {
                    onOpenChange(false);
                    onFocusAmenityOnMap?.(amenity);
                  }}
                />
              )}

              {/* TAB: TIỆN ÍCH */}
              {activeTab === "tien-ich" && (
                <div className="p-6 sm:p-8 max-w-[820px] mx-auto animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="mb-6 border-l-4 border-green-500 pl-4">
                    <h2 className="text-2xl font-bold text-gray-900">
                      {acf.ti_title || "Tiện Ích Nội Khu"}
                    </h2>
                    {acf.ti_title_sub && (
                      <p className="text-green-600 font-semibold mt-1 uppercase text-sm">
                        {acf.ti_title_sub}
                      </p>
                    )}
                  </div>

                  {acf.ti_desc && (
                    <div
                      className={`${htmlProseClasses} mb-8`}
                      dangerouslySetInnerHTML={{ __html: acf.ti_desc }}
                    />
                  )}

                  {Array.isArray(acf.ti_list) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {acf.ti_list.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            const imgs = acf
                              .ti_list!.filter((x) => x.img)
                              .map((x) => ({ src: x.img!, caption: x.title }));
                            const imgIdx = imgs.findIndex((x) => x.src === item.img);
                            if (imgIdx >= 0) openLightbox(imgs, imgIdx);
                          }}
                          className="group relative rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-white aspect-[4/3] cursor-zoom-in"
                        >
                          {item.img && (
                            <Image
                              src={item.img}
                              alt={item.title || "Tiện ích"}
                              fill
                              sizes="(max-width: 640px) 100vw, 400px"
                              className="object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-gray-900/90 to-transparent p-5 pt-12">
                            <h3 className="text-white font-bold text-lg">{item.title}</h3>
                            {item.sub_title && (
                              <p className="text-green-400 text-sm font-medium">
                                {item.sub_title}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: MẶT BẰNG */}
              {activeTab === "mat-bang" && (
                <div className="p-6 sm:p-8 max-w-[820px] mx-auto animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="mb-6 border-l-4 border-orange-500 pl-4">
                    <h2 className="text-2xl font-bold text-gray-900">
                      {acf.mb_title || "Mặt Bằng Dự Án"}
                    </h2>
                    {acf.mb_title_sub && (
                      <p className="text-orange-600 font-semibold mt-1 uppercase text-sm">
                        {acf.mb_title_sub}
                      </p>
                    )}
                  </div>

                  {acf.mb_content && (
                    <div
                      className={`${htmlProseClasses} mb-8`}
                      dangerouslySetInnerHTML={{ __html: acf.mb_content }}
                    />
                  )}

                  {acf.mb_img && (
                    <button
                      type="button"
                      onClick={() =>
                        openLightbox([
                          { src: acf.mb_img!, caption: acf.mb_title || "Mặt bằng tổng thể" },
                        ])
                      }
                      className="group relative w-full min-h-[380px] sm:min-h-[500px] rounded-3xl overflow-hidden bg-gray-50 border border-gray-200 block cursor-zoom-in"
                    >
                      <Image
                        src={acf.mb_img}
                        alt="Mặt bằng"
                        fill
                        sizes="(max-width: 1024px) 100vw, 820px"
                        className="object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      <span className="absolute bottom-4 right-4 bg-gray-900/80 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full backdrop-blur-sm flex items-center gap-1.5 shadow-lg">
                        <ZoomIn className="w-3.5 h-3.5" /> Nhấn để phóng to mặt bằng
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* TAB: SẢN PHẨM / THIẾT KẾ */}
              {activeTab === "san-pham" && (
                <div className="p-6 sm:p-8 max-w-[820px] mx-auto animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="mb-6 border-l-4 border-purple-600 pl-4">
                    <h2 className="text-2xl font-bold text-gray-900">
                      {acf.sp_title || "Thiết Kế Căn Hộ"}
                    </h2>
                    {acf.sp_title_sub && (
                      <p className="text-purple-600 font-semibold mt-1 uppercase text-sm">
                        {acf.sp_title_sub}
                      </p>
                    )}
                  </div>

                  {acf.sp_desc && (
                    <div
                      className={`${htmlProseClasses} mb-8`}
                      dangerouslySetInnerHTML={{ __html: acf.sp_desc }}
                    />
                  )}

                  {Array.isArray(acf.sp_list) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                      {acf.sp_list.map((item, idx) => (
                        <div key={idx} className="flex flex-col gap-3">
                          <div
                            onClick={() => {
                              const imgs = acf
                                .sp_list!.filter((x) => x.img)
                                .map((x) => ({ src: x.img!, caption: x.title }));
                              const imgIdx = imgs.findIndex((x) => x.src === item.img);
                              if (imgIdx >= 0) openLightbox(imgs, imgIdx);
                            }}
                            className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-lg border border-gray-100 group cursor-zoom-in"
                          >
                            {item.img ? (
                              <Image
                                src={item.img}
                                alt={item.title || "Thiết kế"}
                                fill
                                sizes="(max-width: 640px) 100vw, 400px"
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
                                Chưa có hình
                              </div>
                            )}
                          </div>
                          <h3 className="text-center font-bold text-gray-800 text-base sm:text-lg">
                            {item.title}
                          </h3>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: THƯ VIỆN ẢNH */}
              {activeTab === "thu-vien" && (
                <div className="p-6 sm:p-8 mx-auto animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="mb-8 border-l-4 border-rose-500 pl-4">
                    <h2 className="text-2xl font-bold text-gray-900">Thư Viện Hình Ảnh</h2>
                    <p className="text-rose-600 font-semibold mt-1 uppercase text-sm">
                      Hình ảnh thực tế &amp; phối cảnh
                    </p>
                  </div>

                  {Array.isArray(acf.tv_imgs) && acf.tv_imgs.length > 0 ? (
                    <div className="columns-1 sm:columns-2 gap-6 space-y-6">
                      {acf.tv_imgs.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            const imgs = acf
                              .tv_imgs!.filter((x) => x.img)
                              .map((x) => ({ src: x.img!, caption: x.title }));
                            const imgIdx = imgs.findIndex((x) => x.src === item.img);
                            if (imgIdx >= 0) openLightbox(imgs, imgIdx);
                          }}
                          className="break-inside-avoid relative group rounded-3xl overflow-hidden shadow-lg border border-gray-100 cursor-zoom-in"
                        >
                          <img
                            src={item.img}
                            alt={item.title || `Gallery ${idx + 1}`}
                            loading="lazy"
                            className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          {item.title && (
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                              <p className="text-white font-medium text-center text-sm">
                                {item.title}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic text-center py-10">
                      Dự án chưa cập nhật thư viện ảnh.
                    </p>
                  )}
                </div>
              )}

              {/* TAB: LIÊN HỆ & FAQ (Local SEO + Tư vấn trực tiếp) */}
              {activeTab === "lien-he" && (
                <div className="p-6 sm:p-8 max-w-[820px] mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
                    <h2 className="text-xl sm:text-2xl font-bold">
                      Nhận bảng giá &amp; lịch tham quan {projectData.title}
                    </h2>
                    <p className="text-blue-100 text-sm mt-2 leading-relaxed">
                      Kết nối trực tiếp chuyên viên tư vấn DXMD Vietnam để nhận mặt bằng chi tiết,
                      chính sách ưu đãi mới nhất và đặt lịch xem nhà mẫu.
                    </p>
                    <div className="flex flex-wrap gap-3 mt-5">
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm px-5 py-2.5 rounded-xl shadow-lg transition-colors"
                        >
                          <Phone className="w-4 h-4" />
                          Gọi Hotline {projectData.phone || DEFAULT_HOTLINE}
                        </a>
                      )}
                      <a
                        href="https://zalo.me/s/1063372571544397499/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-sm px-5 py-2.5 rounded-xl transition-colors"
                      >
                        Mở Zalo Mini App
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>

                  {acf.lh_content && (
                    <div className="bg-gray-50 rounded-2xl border border-gray-200/70 p-5 sm:p-6">
                      <div
                        className={htmlProseClasses}
                        dangerouslySetInnerHTML={{ __html: acf.lh_content }}
                      />
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-l-4 border-blue-600 pl-3">
                      <HelpCircle className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900">
                        Câu hỏi thường gặp
                      </h3>
                    </div>
                    <div className="space-y-3">
                      {faqs.map((faq, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 shadow-sm"
                        >
                          <h4 className="font-bold text-gray-900 text-sm sm:text-base">
                            {faq.question}
                          </h4>
                          <p className="text-gray-600 text-sm mt-2 leading-relaxed">
                            {faq.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Fullscreen Image Lightbox */}
      <Dialog open={lightboxIndex !== null} onOpenChange={(open) => !open && closeLightbox()}>
        <DialogContent
          aria-describedby={undefined}
          className="w-[96vw] max-w-5xl h-[88vh] bg-black/95 border border-white/10 p-2 sm:p-4 flex flex-col items-center justify-center rounded-2xl [&>button]:hidden"
        >
          <DialogTitle className="sr-only">
            {activeLightbox?.caption || "Xem phóng to hình ảnh"}
          </DialogTitle>

          <button
            onClick={closeLightbox}
            className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>

          {lightboxImages.length > 1 && (
            <>
              <button
                onClick={goPrev}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                aria-label="Ảnh trước"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={goNext}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                aria-label="Ảnh tiếp theo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {activeLightbox && (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 overflow-auto p-2">
              <img
                src={activeLightbox.src}
                alt={activeLightbox.caption || "Hình ảnh dự án"}
                className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-2xl"
              />
              {(activeLightbox.caption || lightboxImages.length > 1) && (
                <div className="text-center text-white/90 text-xs sm:text-sm font-medium px-4">
                  {activeLightbox.caption}
                  {lightboxImages.length > 1 && lightboxIndex !== null && (
                    <span className="text-white/50 ml-2">
                      ({lightboxIndex + 1}/{lightboxImages.length})
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default React.memo(SingleProjectInfoSheet);
