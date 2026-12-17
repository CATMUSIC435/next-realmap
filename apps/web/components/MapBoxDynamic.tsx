"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { PanelLeftOpen, Layers, Box, Compass, MapPin, Loader2 } from "lucide-react";
import { getMapPreviewUrl } from "@dxmd/shared/utils";
import type { ProjectListItem } from "@dxmd/shared/types/project";

export interface MapBoxProps {
  lat: number;
  lng: number;
  initialProjects?: ProjectListItem[];
}

const MapBoxInteractive = dynamic<MapBoxProps>(() => import("./MapBox"), {
  ssr: false,
  loading: () => (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
      <div className="bg-gray-900/90 text-white px-4 py-2 rounded-full shadow-2xl border border-white/15 flex items-center gap-2 text-xs sm:text-sm font-semibold whitespace-nowrap">
        <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />
        <span>Đang tải bản đồ 3D...</span>
      </div>
    </div>
  ),
});

export default function MapBoxDynamic({ lat, lng, initialProjects }: MapBoxProps) {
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

  const previewUrl = getMapPreviewUrl({ lat, lng, zoom: 11.5, w: 960, h: 640 });
  const count = initialProjects?.length || 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100">
      {/* Keep static preview underneath while Mapbox GL chunk loads to eliminate white flash */}
      <img
        src={previewUrl}
        alt="Bản đồ dự án bất động sản tương tác 3D DXMD RealMap"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
      />

      {/* Interactive preview shell matching live MapBox layout for sub-1.5s LCP & 0 CLS */}
      {!isInteractive && (
        <div
          onClick={() => setIsInteractive(true)}
          className="relative z-10 h-full w-full cursor-pointer select-none"
        >

          {/* Top-left Project Directory Pill matching interactive state */}
          <div className="absolute top-4 left-4 z-10">
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              className="bg-white/95 backdrop-blur-md shadow-lg rounded-xl h-11 px-3.5 border border-gray-200/80 flex items-center gap-2 font-semibold text-gray-800 hover:bg-blue-50 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4 text-blue-600" />
              <span className="text-xs sm:text-sm">
                Dự án {count > 0 ? `(${count})` : ""}
              </span>
            </button>
          </div>

          {/* Top-right Map Controls matching interactive state */}
          <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              aria-label="Chuyển bản đồ Vệ tinh"
              className="h-10 w-10 rounded-xl bg-white/95 text-gray-700 border border-gray-200/80 shadow-lg flex items-center justify-center"
            >
              <Layers className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              aria-label="Chế độ bản đồ 3D"
              className="h-10 w-10 rounded-xl bg-white/95 text-gray-700 border border-gray-200/80 shadow-lg flex items-center justify-center"
            >
              <Box className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              aria-label="Xem toàn bộ dự án"
              className="h-10 w-10 rounded-xl bg-white/95 text-gray-700 border border-gray-200/80 shadow-lg flex items-center justify-center"
            >
              <Compass className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom interactive prompt pill */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 max-w-[92vw]">
            <button
              type="button"
              onClick={() => setIsInteractive(true)}
              className="bg-gray-900/90 hover:bg-blue-700 text-white px-4 py-2.5 rounded-full shadow-2xl border border-white/15 flex items-center gap-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Chạm để khám phá bản đồ 3D ({count || 34} dự án)</span>
            </button>
          </div>
        </div>
      )}

      {isInteractive && (
        <div className="absolute inset-0 z-10">
          <MapBoxInteractive lat={lat} lng={lng} initialProjects={initialProjects} />
        </div>
      )}
    </div>
  );
}
