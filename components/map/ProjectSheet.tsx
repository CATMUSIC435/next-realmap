"use client";
import { useMapStore } from "@/hooks/useMapStore";
import { Sheet, SheetContent, SheetFooter, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Heart, Scale, Phone, View } from "lucide-react";
import { sanitizePhoneHref } from "@/lib/utils";

export default function ProjectSheet() {
  const {
    isSheetOpen,
    setIsSheetOpen,
    selectedProject: selected,
    favoriteIds,
    toggleFavorite,
    compareIds,
    toggleCompare,
  } = useMapStore();

  const isFav = selected ? favoriteIds.includes(selected.id) : false;
  const isCompared = selected ? compareIds.includes(selected.id) : false;
  const telHref = selected ? sanitizePhoneHref(selected.phone) : undefined;

  return (
    <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
      <SheetContent
        side="right"
        className="w-[100vw] sm:w-[420px] md:w-[500px] overflow-y-auto no-scrollbar font-sans border-l border-gray-100 shadow-2xl p-0"
      >
        {selected && (
          <div className="flex flex-col">
            <div className="relative w-full aspect-[4/3] bg-gray-100">
              <Image
                src={selected.bannerImg || selected.image}
                alt={selected.title}
                fill
                sizes="(max-width: 768px) 100vw, 500px"
                priority
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

              {selected.has360 && (
                <span className="absolute top-4 left-4 bg-emerald-700 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5">
                  <View className="w-3.5 h-3.5" /> Hỗ trợ Tour 360°
                </span>
              )}

              <div className="absolute bottom-4 left-6 right-6 flex flex-col items-start">
                {selected.logoWhite && (
                  <div className="relative h-12 w-32 mb-2">
                    <Image
                      src={selected.logoWhite}
                      alt="Logo"
                      fill
                      sizes="128px"
                      className="object-contain object-left"
                    />
                  </div>
                )}
                <SheetTitle className="text-2xl font-bold text-white mb-1 shadow-sm text-left">
                  {selected.tqTitle || selected.title}
                </SheetTitle>
                {(selected.tqTitleSub || selected.slogan) && (
                  <p className="text-sm text-yellow-400 font-semibold mb-2 drop-shadow-md">
                    {selected.tqTitleSub || selected.slogan}
                  </p>
                )}
                <p className="text-sm text-gray-200 flex items-center gap-1.5 opacity-95 drop-shadow-md">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>{selected.location}</span>
                </p>
              </div>
            </div>

            <div className="p-6 flex flex-col gap-5">
              {/* Quick Actions Row */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleFavorite(selected.id)}
                  className={`flex-1 rounded-xl text-xs font-semibold ${
                    isFav ? "border-rose-200 bg-rose-50 text-rose-600" : ""
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 mr-1.5 ${isFav ? "fill-current" : ""}`} />
                  {isFav ? "Đã lưu" : "Lưu dự án"}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleCompare(selected.id)}
                  className={`flex-1 rounded-xl text-xs font-semibold ${
                    isCompared ? "border-blue-200 bg-blue-50 text-blue-600" : ""
                  }`}
                >
                  <Scale className="w-3.5 h-3.5 mr-1.5" />
                  {isCompared ? "Đang so sánh" : "So sánh"}
                </Button>

                {telHref && (
                  <a href={telHref} className="shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl text-xs font-semibold border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    >
                      <Phone className="w-3.5 h-3.5 mr-1" />
                      Gọi
                    </Button>
                  </a>
                )}
              </div>

              {selected.tqList && selected.tqList.length > 0 && (
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100/50 space-y-3 text-sm">
                  {selected.tqList.map((item, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between gap-3 ${
                        idx !== selected.tqList!.length - 1
                          ? "border-b border-blue-100 pb-2"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.img && (
                          <img
                            src={item.img}
                            alt={item.title || ""}
                            loading="lazy"
                            className="w-4 h-4 object-contain brightness-0 opacity-50 shrink-0"
                          />
                        )}
                        <span className="text-gray-500 font-medium">{item.title}</span>
                      </div>
                      <span className="font-semibold text-gray-900 text-right max-w-[60%]">
                        {item.desc}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {selected.gtDesc || selected.summaryText ? (
                <p className="text-sm text-gray-600 leading-relaxed text-justify">
                  {selected.gtDesc || selected.summaryText}
                </p>
              ) : selected.excerptHtml ? (
                <div
                  className="text-sm text-gray-600 leading-relaxed text-justify line-clamp-4 prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: selected.excerptHtml }}
                />
              ) : (
                <p className="text-sm text-gray-600 leading-relaxed text-justify line-clamp-4">
                  Để biết thêm chi tiết về {selected.title}, bảng giá hiện tại, chính sách bán hàng và tham quan thực tế, quý khách vui lòng xem thông tin chi tiết của dự án.
                </p>
              )}

              <SheetFooter className="mt-1">
                <Link href={`/du-an/${selected.slug}`} className="w-full">
                  <Button className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white rounded-xl h-12 shadow-lg shadow-blue-500/25 transition-all font-medium text-base">
                    Xem chi tiết bản đồ
                  </Button>
                </Link>
              </SheetFooter>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
