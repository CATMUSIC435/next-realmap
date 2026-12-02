"use client";
import dynamic from "next/dynamic";
import type { ProjectListItem } from "@/types/project";

export interface MapBoxProps {
  lat: number;
  lng: number;
  initialProjects?: ProjectListItem[];
}

const MapBoxDynamic = dynamic<MapBoxProps>(() => import("./MapBox"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center h-full w-full bg-gray-50 text-gray-500 gap-3">
      <div className="w-10 h-10 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
      <p className="font-medium text-sm">Đang tải bản đồ dự án...</p>
    </div>
  ),
});

export default MapBoxDynamic;
