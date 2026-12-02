"use client";
import dynamic from "next/dynamic";
import type { ProjectDetail } from "@/types/project";

export interface SingleMapProps {
  project: ProjectDetail;
  lat: number;
  lng: number;
}

const SingleMapDynamic = dynamic<SingleMapProps>(() => import("./single-map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 gap-3">
      <div className="w-9 h-9 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
      <span className="text-sm font-medium text-gray-500">Đang tải bản đồ dự án...</span>
    </div>
  ),
});

export default SingleMapDynamic;
