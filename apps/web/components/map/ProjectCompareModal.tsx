"use client";
import Image from "next/image";
import Link from "next/link";
import { Dialog, DialogContent, DialogTitle } from "@dxmd/ui/dialog";
import { Button } from "@dxmd/ui/button";
import { Check, Minus, X, ArrowRight, Phone } from "lucide-react";
import { haversineDistanceKm, sanitizePhoneHref } from "@dxmd/shared/utils";
import type { Coords, ProjectListItem } from "@dxmd/shared/types/project";

interface ProjectCompareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectListItem[];
  userCoords: Coords | null;
  onRemove: (id: number) => void;
  onClear: () => void;
}

export default function ProjectCompareModal({
  open,
  onOpenChange,
  projects,
  userCoords,
  onRemove,
  onClear,
}: ProjectCompareModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="w-[96vw] max-w-5xl max-h-[90vh] overflow-y-auto no-scrollbar bg-white p-0 rounded-2xl border border-gray-200 shadow-2xl"
      >
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-gray-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <DialogTitle className="text-lg sm:text-xl font-bold text-gray-900">
              So sánh nhanh dự án ({projects.length}/3)
            </DialogTitle>
            <p className="text-xs text-gray-500 mt-0.5">
              Đối chiếu vị trí, chủ đầu tư, tiện ích trải nghiệm và liên hệ trực tiếp
            </p>
          </div>
          {projects.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onClear();
                onOpenChange(false);
              }}
              className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 mr-6"
            >
              Xóa tất cả
            </Button>
          )}
        </div>

        <div className="p-4 sm:p-6 overflow-x-auto">
          {projects.length === 0 ? (
            <p className="text-center text-gray-500 py-12 text-sm">
              Chọn từ 2 đến 3 dự án trong danh sách để bắt đầu so sánh.
            </p>
          ) : (
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className="w-36 text-left align-top p-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Tiêu chí
                  </th>
                  {projects.map((p) => (
                    <th key={p.id} className="align-top p-2 min-w-[180px]">
                      <div className="relative rounded-xl overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <button
                          onClick={() => onRemove(p.id)}
                          className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                          title="Bỏ khỏi so sánh"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="relative w-full aspect-[16/10] bg-gray-100">
                          <Image
                            src={p.bannerImg || p.image}
                            alt={p.title}
                            fill
                            sizes="240px"
                            className="object-cover"
                          />
                        </div>
                        <div className="p-3 text-left">
                          <div className="font-bold text-gray-900 line-clamp-1">{p.title}</div>
                          <div className="text-xs text-blue-600 font-semibold mt-0.5">
                            {p.region}
                          </div>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="p-3 font-semibold text-gray-500">Vị trí</td>
                  {projects.map((p) => (
                    <td key={p.id} className="p-3 text-gray-800 align-top">
                      {p.location}
                    </td>
                  ))}
                </tr>
                {userCoords && (
                  <tr className="bg-blue-50/30">
                    <td className="p-3 font-semibold text-gray-500">Khoảng cách</td>
                    {projects.map((p) => (
                      <td key={p.id} className="p-3 font-bold text-blue-700">
                        ~{haversineDistanceKm(userCoords, { lat: p.lat, lng: p.lng }).toFixed(1)} km
                      </td>
                    ))}
                  </tr>
                )}
                <tr>
                  <td className="p-3 font-semibold text-gray-500">Chủ đầu tư</td>
                  {projects.map((p) => (
                    <td key={p.id} className="p-3 text-gray-800">
                      {p.developer || <Minus className="w-4 h-4 text-gray-300" />}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-gray-500">Ngân hàng</td>
                  {projects.map((p) => (
                    <td key={p.id} className="p-3 text-gray-800">
                      {p.bank || <Minus className="w-4 h-4 text-gray-300" />}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-gray-500">Tour 360°</td>
                  {projects.map((p) => (
                    <td key={p.id} className="p-3">
                      {p.has360 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" /> Có Tour 360°
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Chưa có</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-gray-500">Nhà mẫu</td>
                  {projects.map((p) => (
                    <td key={p.id} className="p-3">
                      {p.hasModelHouse ? (
                        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" /> Có ghim Nhà mẫu
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Chưa ghim</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-gray-500">Video Review</td>
                  {projects.map((p) => (
                    <td key={p.id} className="p-3">
                      {p.hasVideo ? (
                        <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" /> Có Video
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Đang cập nhật</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-gray-500">Hành động</td>
                  {projects.map((p) => {
                    const telHref = sanitizePhoneHref(p.phone);
                    return (
                      <td key={p.id} className="p-3">
                        <div className="flex flex-col gap-2">
                          <Link href={`/du-an/${p.slug}`}>
                            <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl text-xs">
                              Xem bản đồ <ArrowRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          </Link>
                          {telHref && (
                            <a href={telHref}>
                              <Button
                                size="sm"
                                variant="outline"
                                className="w-full rounded-xl text-xs border-gray-200"
                              >
                                <Phone className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                                {p.phone}
                              </Button>
                            </a>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
