"use client";
import {
  Box,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Sun,
  Sunset,
  Moon,
  CircleDot,
  X,
  Compass,
} from "lucide-react";
import type { CameraPreset, LightingPreset } from "@/lib/mapbox3d";

interface Project3DControlsProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  cameraPreset: CameraPreset;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  isOrbiting: boolean;
  onToggleOrbit: () => void;
  onRotateStep: (deltaDeg: number) => void;
  lighting: LightingPreset;
  onSelectLighting: (preset: LightingPreset) => void;
  showRadiusRings: boolean;
  onToggleRadiusRings: () => void;
}

export default function Project3DControls({
  isOpen,
  onToggleOpen,
  cameraPreset,
  onSelectCameraPreset,
  isOrbiting,
  onToggleOrbit,
  onRotateStep,
  lighting,
  onSelectLighting,
  showRadiusRings,
  onToggleRadiusRings,
}: Project3DControlsProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute top-[60px] sm:top-[68px] inset-x-3.5 sm:inset-x-auto sm:right-4 z-30 sm:w-[336px] bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/80 p-3 flex flex-col gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
        <div className="flex items-center gap-1.5">
          <span className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center">
            <Box className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-bold text-gray-900">Tương tác dự án 3D</span>
        </div>
        <button
          onClick={onToggleOpen}
          className="text-gray-400 hover:text-gray-700 p-0.5 rounded-full"
          aria-label="Đóng bảng điều khiển 3D"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Camera View Presets */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Góc nhìn Camera
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "2d" as const, label: "2D Phẳng" },
            { id: "aerial" as const, label: "3D Toàn cảnh" },
            { id: "closeup" as const, label: "3D Cận cảnh" },
          ].map((cam) => {
            const active = cameraPreset === cam.id;
            return (
              <button
                key={cam.id}
                onClick={() => onSelectCameraPreset(cam.id)}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold border transition-all ${
                  active
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {cam.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 360 Auto-Orbit & Manual Rotate */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Xoay quanh dự án
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleOrbit}
            className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1.5 transition-all ${
              isOrbiting
                ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-emerald-50 hover:text-emerald-700"
            }`}
          >
            {isOrbiting ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isOrbiting ? "Dừng xoay" : "Tự xoay 360°"}
          </button>

          <button
            onClick={() => onRotateStep(-45)}
            className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700"
            title="Xoay trái 45°"
            aria-label="Xoay trái 45 độ"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onRotateStep(45)}
            className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700"
            title="Xoay phải 45°"
            aria-label="Xoay phải 45 độ"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Lighting / Time of Day */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Ánh sáng &amp; Khung cảnh 3D
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "day" as const, label: "Ban ngày", icon: Sun },
            { id: "sunset" as const, label: "Hoàng hôn", icon: Sunset },
            { id: "night" as const, label: "Ban đêm", icon: Moon },
          ].map((mode) => {
            const Icon = mode.icon;
            const active = lighting === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => onSelectLighting(mode.id)}
                className={`py-1.5 px-1.5 rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1 transition-all whitespace-nowrap ${
                  active
                    ? "bg-gray-900 text-white border-gray-900 shadow-sm"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Radius Rings Toggle */}
      <button
        onClick={onToggleRadiusRings}
        className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-between transition-all ${
          showRadiusRings
            ? "bg-blue-50 text-blue-700 border-blue-200"
            : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
        }`}
      >
        <span className="flex items-center gap-1.5">
          <CircleDot className="w-3.5 h-3.5" />
          Vòng bán kính 500m – 2km
        </span>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
            showRadiusRings ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600"
          }`}
        >
          {showRadiusRings ? "BẬT" : "TẮT"}
        </span>
      </button>

      <p className="text-[10px] text-gray-400 flex items-center gap-1 px-0.5">
        <Compass className="w-3 h-3 shrink-0" />
        Mẹo: Chụm 2 ngón xoay hoặc vuốt nghiêng trên màn hình cảm ứng.
      </p>
    </div>
  );
}
