"use client";
import { Button } from "@dxmd/ui/button";
import { Loader2, Navigation, Calendar as CalendarIcon, ArrowLeft, Search, X } from "lucide-react";
import Link from "next/link";
import DirectionsMenu from "../map/DirectionsMenu";
import type { ProjectEvent } from "@dxmd/shared/types/project";

interface EventMapCardProps {
  event: ProjectEvent;
  projectSlug: string;
  projectName: string;
  distance: string | null;
  duration: string | null;
  hasActiveRoute: boolean;
  isRouting: boolean;
  onDrawRoute: () => void;
  onToggleManualInput: () => void;
  onClearRoute: () => void;
  onOpenGoogleMaps: () => void;
  onOpenGrab?: () => void;
  onOpenXanhSM?: () => void;
}

export default function EventMapCard({
  event,
  projectSlug,
  projectName,
  distance,
  duration,
  hasActiveRoute,
  isRouting,
  onDrawRoute,
  onToggleManualInput,
  onClearRoute,
  onOpenGoogleMaps,
  onOpenGrab,
  onOpenXanhSM,
}: EventMapCardProps) {
  const eventTitle = event.name_event || "Sự kiện";
  const displayLocationText = event.description_event || "Chỉ đường đến sự kiện";

  return (
    <div className="absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 w-[94%] sm:w-[96%] max-w-[540px] bg-white/95 backdrop-blur-md p-3 sm:p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border border-gray-100">
      <div className="flex-1 min-w-0 sm:pr-3 sm:border-r border-gray-200">
        <div className="flex flex-col">
          <Link
            href={`/du-an/${projectSlug}`}
            className="text-[10px] text-blue-600 font-bold uppercase hover:underline flex items-center gap-1 mb-1 w-fit"
          >
            <ArrowLeft className="w-3 h-3" />
            {projectName}
          </Link>
          <h1 className="text-sm sm:text-base font-bold text-gray-900 truncate" title={eventTitle}>
            {eventTitle}
          </h1>
          {event.time_event && (
            <span className="text-[10px] sm:text-[11px] font-bold text-rose-600 uppercase tracking-widest mt-1 flex items-center gap-1">
              <CalendarIcon className="w-3 h-3 shrink-0" />
              <span className="truncate">{event.time_event}</span>
            </span>
          )}
          <div className="text-[11px] sm:text-xs text-gray-500 mt-1 flex items-center gap-1.5 flex-wrap">
            {distance && (
              <span className="inline-flex items-center gap-1 font-semibold text-rose-700 bg-rose-50 border border-rose-100 px-1.5 py-0.5 rounded-md shrink-0">
                {distance}
                {duration ? ` · ${duration}` : ""}
                {hasActiveRoute && (
                  <button
                    onClick={onClearRoute}
                    className="ml-0.5 text-rose-400 hover:text-rose-700"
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
        </div>
      </div>

      <div className="flex shrink-0 gap-2 items-center justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
        <Button
          onClick={onDrawRoute}
          disabled={isRouting}
          variant="default"
          size="icon"
          title="Chỉ đường từ vị trí của tôi (GPS)"
          className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl h-10 w-10 sm:h-11 sm:w-11 shadow-md shadow-rose-500/20"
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
          title="Nhập điểm xuất phát tùy chọn"
          className="rounded-xl h-10 w-10 sm:h-11 sm:w-11 border-gray-200 hover:bg-gray-100 text-gray-700"
        >
          <Search className="w-4 h-4 sm:w-5 sm:h-5" />
        </Button>

        <DirectionsMenu
          onOpenGoogleMaps={onOpenGoogleMaps}
          onOpenGrab={onOpenGrab}
          onOpenXanhSM={onOpenXanhSM}
        />
      </div>
    </div>
  );
}
