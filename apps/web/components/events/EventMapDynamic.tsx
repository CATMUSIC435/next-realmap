"use client";
import dynamic from "next/dynamic";
import type { ProjectEvent, ProjectDetail } from "@dxmd/shared/types/project";

export interface EventMapProps {
  project: ProjectDetail;
  event: ProjectEvent & { slug: string };
  lat: number;
  lng: number;
}

const EventMapDynamic = dynamic<EventMapProps>(() => import("./EventMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 gap-3">
      <div className="w-9 h-9 rounded-full border-4 border-rose-600 border-t-transparent animate-spin" />
      <span className="text-sm font-medium text-gray-500">Đang tải bản đồ sự kiện...</span>
    </div>
  ),
});

export default EventMapDynamic;
