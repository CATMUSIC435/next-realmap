"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Navigation, Info, Phone, Map as MapIcon, Box, Layers, Share2 } from "lucide-react";
import { getMapPreviewUrl, sanitizePhoneHref } from "@dxmd/shared/utils";
import type { ProjectDetail } from "@dxmd/shared/types/project";

export interface SingleMapProps {
  project: ProjectDetail;
  lat: number;
  lng: number;
}

const SingleMapInteractive = dynamic<SingleMapProps>(() => import("./single-map"), {
  ssr: false,
  loading: () => null,
});

export default function SingleMapDynamic({ project, lat, lng }: SingleMapProps) {
  const [isInteractive, setIsInteractive] = useState(false);

  useEffect(() => {
    if (isInteractive) return;

    const activate = () => setIsInteractive(true);
    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "touchstart",
      "mousemove",
      "wheel",
      "keydown",
    ];
    events.forEach((ev) => window.addEventListener(ev, activate, { passive: true, once: true }));

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, activate));
    };
  }, [isInteractive]);

  const previewUrl = getMapPreviewUrl({ lat, lng, zoom: 15, w: 960, h: 640, pin: true });
  const telHref = sanitizePhoneHref(project.phone);
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100">
      {!isInteractive && (
        <div
          onClick={() => setIsInteractive(true)}
          className="relative h-full w-full cursor-pointer select-none"
        >
          <img
            src={previewUrl}
            alt={`Bản đồ vị trí dự án ${project.title}`}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover"
          />

          {/* Top-left BackButton */}
          <div className="absolute top-3.5 sm:top-4 left-3.5 sm:left-4 z-10">
            <Link
              href="/"
              onClick={(e) => e.stopPropagation()}
              className="bg-white/95 backdrop-blur-md shadow-lg rounded-xl flex items-center gap-1.5 font-semibold text-xs sm:text-sm h-9 sm:h-10 px-3 border border-gray-200/80 text-gray-800"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Về bản đồ lớn</span>
            </Link>
          </div>

          {/* Top-right Controls Preview */}
          <div className="absolute top-3.5 sm:top-4 right-3.5 sm:right-4 z-10 flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              aria-label="Chuyển bản đồ Vệ tinh"
              className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-white/95 text-gray-700 border border-gray-200/80 shadow-lg flex items-center justify-center"
            >
              <Layers className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              aria-label="Mở chế độ tương tác 3D"
              className="h-9 px-2.5 sm:h-11 sm:px-3 rounded-xl bg-blue-600 text-white border border-blue-500 shadow-lg flex items-center gap-1 text-xs font-bold"
            >
              <Box className="w-4 h-4" />
              <span>3D</span>
            </button>
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              aria-label="Chia sẻ dự án"
              className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-white/95 text-gray-700 border border-gray-200/80 shadow-lg flex items-center justify-center"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          {/* Instant SSR-rendered Bottom Project Card */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 w-[95%] sm:w-[96%] max-w-[660px] bg-white/95 backdrop-blur-md px-3 py-3 sm:p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border border-gray-100"
          >
            <div className="flex-1 min-w-0 sm:pr-3 sm:border-r border-gray-200">
              <p className="text-sm sm:text-base font-bold text-gray-900 truncate">
                {project.title}
              </p>
              <p className="text-[11px] sm:text-xs text-gray-600 truncate mt-0.5">
                {project.location}
              </p>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setIsInteractive(true)}
                className="h-9 px-3 sm:h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
              >
                <Navigation className="w-3.5 h-3.5" />
                Chỉ đường 3D
              </button>
              <button
                type="button"
                onClick={() => setIsInteractive(true)}
                aria-label="Xem thông tin dự án"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-gray-200 bg-gray-50 text-gray-700 flex items-center justify-center"
              >
                <Info className="w-4 h-4" />
              </button>
              {telHref && (
                <a
                  href={telHref}
                  aria-label={`Gọi hotline ${project.phone}`}
                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 flex items-center justify-center"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Mở bằng Google Maps"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl border border-gray-200 bg-white text-gray-700 flex items-center justify-center"
              >
                <MapIcon className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {isInteractive && <SingleMapInteractive project={project} lat={lat} lng={lng} />}
    </div>
  );
}
