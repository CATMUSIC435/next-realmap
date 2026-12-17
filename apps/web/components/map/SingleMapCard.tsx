"use client";
import { Button } from "@dxmd/ui/button";
import {
  Loader2,
  Navigation,
  Youtube,
  ExternalLink,
  Search,
  X,
  Info,
  Phone,
  View,
} from "lucide-react";
import DirectionsMenu from "./DirectionsMenu";
import { sanitizePhoneHref } from "@dxmd/shared/utils";
import type { ProjectDetail } from "@dxmd/shared/types/project";

interface SingleMapCardProps {
  project: ProjectDetail;
  distance: string | null;
  duration: string | null;
  hasActiveRoute: boolean;
  isRouting: boolean;
  routeType?: "project" | "model";
  onRouteTypeChange?: (type: "project" | "model") => void;
  onDrawRoute: () => void;
  onToggleManualInput: () => void;
  onClearRoute: () => void;
  onOpenGoogleMaps: () => void;
  onOpenInfo: () => void;
  onOpenVideo?: () => void;
  onOpen360?: () => void;
  onOpenGrab?: () => void;
  onOpenXanhSM?: () => void;
}

export default function SingleMapCard({
  project,
  distance,
  duration,
  hasActiveRoute,
  isRouting,
  routeType = "project",
  onRouteTypeChange,
  onDrawRoute,
  onToggleManualInput,
  onClearRoute,
  onOpenGoogleMaps,
  onOpenInfo,
  onOpenVideo,
  onOpen360,
  onOpenGrab,
  onOpenXanhSM,
}: SingleMapCardProps) {
  const hasModel = Boolean(project.acf?.["vị_tri_nha_mẫu"]);
  const hasTvVideo =
    (Array.isArray(project.acf?.tv_video) && project.acf.tv_video.length > 0) ||
    (typeof project.acf?.tv_video === "string" && project.acf.tv_video.trim().length > 0);
  const hasMedia = Boolean(
    hasTvVideo ||
      project.acf?.video_tiktok ||
      project.acf?.video_youtube ||
      project.acf?.tin_tuc ||
      project.acf?.facebook_post ||
      (project.events && project.events.length > 0) ||
      (project.acf?.events && project.acf.events.length > 0)
  );
  const telHref = sanitizePhoneHref(project.phone);

  const displayLocationText =
    routeType === "model" && hasModel
      ? "Nhà mẫu / Sales Gallery"
      : project.location.split(",")[0];

  return (
    <div className="absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 w-[95%] sm:w-[96%] max-w-[660px] bg-white/95 backdrop-blur-md px-2.5 py-3 sm:p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border border-gray-100">
      {/* Row 1 on mobile / Left side on desktop: Full-width Project Info */}
      <div className="flex-1 min-w-0 sm:pr-3 sm:border-r border-gray-200">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <h1
              className="text-sm sm:text-base font-bold text-gray-900 truncate"
              title={project.title}
            >
              {project.title || "Tên dự án"}
            </h1>
            {project.website && (
              <a
                href={project.website}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 flex items-center justify-center bg-blue-50 hover:bg-blue-100 text-blue-600 rounded p-1 transition-colors border border-blue-200"
                title="Mở Website Dự Án"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {hasModel && onRouteTypeChange && (
            <div className="flex gap-1 bg-gray-100 p-0.5 rounded-lg shrink-0 sm:hidden">
              <button
                onClick={() => onRouteTypeChange("project")}
                className={`text-[10px] px-2 py-0.5 rounded-md transition-colors ${
                  routeType === "project"
                    ? "bg-white shadow-sm font-bold text-blue-600"
                    : "text-gray-500"
                }`}
              >
                Dự án
              </button>
              <button
                onClick={() => onRouteTypeChange("model")}
                className={`text-[10px] px-2 py-0.5 rounded-md transition-colors ${
                  routeType === "model"
                    ? "bg-white shadow-sm font-bold text-rose-600"
                    : "text-gray-500"
                }`}
              >
                Nhà mẫu
              </button>
            </div>
          )}
        </div>

        <div className="text-[11px] sm:text-xs text-gray-500 mt-1 flex items-center gap-1.5 flex-wrap">
          {distance && (
            <span className="inline-flex items-center gap-1 font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded-md shrink-0">
              {distance}
              {duration ? ` · ${duration}` : ""}
              {hasActiveRoute && (
                <button
                  onClick={onClearRoute}
                  className="ml-0.5 text-blue-400 hover:text-blue-700"
                  title="Xóa lộ trình"
                  aria-label="Xóa lộ trình"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          )}
          <span className="truncate">{displayLocationText}</span>
        </div>

        {hasModel && onRouteTypeChange && (
          <div className="hidden sm:flex gap-1 mt-1.5 bg-gray-100 p-0.5 rounded-lg w-fit">
            <button
              onClick={() => onRouteTypeChange("project")}
              className={`text-[11px] px-2.5 py-0.5 rounded-md transition-colors ${
                routeType === "project"
                  ? "bg-white shadow-sm font-bold text-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Vị trí dự án
            </button>
            <button
              onClick={() => onRouteTypeChange("model")}
              className={`text-[11px] px-2.5 py-0.5 rounded-md transition-colors ${
                routeType === "model"
                  ? "bg-white shadow-sm font-bold text-rose-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Nhà mẫu
            </button>
          </div>
        )}
      </div>

      {/* Row 2 on mobile / Right side on desktop: Fits all 8 buttons cleanly inside 360px+ */}
      <div className="flex shrink-0 gap-1 sm:gap-1.5 items-center justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 w-full sm:w-auto">
        <Button
          onClick={onDrawRoute}
          disabled={isRouting}
          variant="default"
          size="icon"
          title="Chỉ đường từ vị trí của tôi (GPS)"
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl h-9 w-9 sm:h-11 sm:w-11 shadow-md shadow-blue-500/20 shrink-0"
        >
          {isRouting ? (
            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
          ) : (
            <Navigation className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </Button>

        <Button
          onClick={onToggleManualInput}
          variant="outline"
          size="icon"
          title="Đo khoảng cách từ điểm mốc / địa chỉ khác"
          className="rounded-xl h-9 w-9 sm:h-11 sm:w-11 border-gray-200 hover:bg-gray-100 text-gray-700 shrink-0"
        >
          <Search className="w-4 h-4 sm:w-5 sm:h-5" />
        </Button>

        <Button
          onClick={onOpenInfo}
          variant="secondary"
          size="icon"
          title="Thông tin chi tiết dự án"
          className="rounded-xl h-9 w-9 sm:h-11 sm:w-11 border border-gray-200 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 text-gray-700 shrink-0"
        >
          <Info className="w-4 h-4 sm:w-5 sm:h-5" />
        </Button>

        {project.tour360Url && onOpen360 && (
          <Button
            onClick={onOpen360}
            variant="outline"
            size="icon"
            title="Tham quan thực tế ảo 360°"
            className="rounded-xl h-9 w-9 sm:h-11 sm:w-11 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 relative shrink-0"
          >
            <View className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="absolute -top-1 -right-1 text-[8px] font-extrabold bg-emerald-700 text-white px-1 rounded-full leading-tight">
              360
            </span>
          </Button>
        )}

        {hasMedia && (
          <Button
            onClick={onOpenVideo}
            variant="outline"
            size="icon"
            title="Thư viện Video, Tin tức & Sự kiện"
            className="rounded-xl h-9 w-9 sm:h-11 sm:w-11 border-gray-200 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 hover:border-red-200 relative shrink-0"
          >
            <Youtube className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse border border-white" />
          </Button>
        )}

        {telHref && (
          <a
            href={telHref}
            title={`Gọi Hotline ${project.phone}`}
            className="inline-flex items-center justify-center rounded-xl h-9 w-9 sm:h-11 sm:w-11 border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors shrink-0"
          >
            <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
          </a>
        )}

        <a
          href="https://zalo.me/s/1063372571544397499/"
          target="_blank"
          rel="noopener noreferrer"
          title="Zalo Mini App"
          className="inline-flex items-center justify-center rounded-xl h-9 w-9 sm:h-11 sm:w-11 border-gray-200 border bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 hover:border-blue-200 transition-colors shrink-0"
        >
          <span className="font-extrabold text-[10px] sm:text-[11px] tracking-tight">Zalo</span>
        </a>

        <DirectionsMenu
          onOpenGoogleMaps={onOpenGoogleMaps}
          onOpenGrab={onOpenGrab}
          onOpenXanhSM={onOpenXanhSM}
        />
      </div>
    </div>
  );
}
