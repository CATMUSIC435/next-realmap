"use client";
import { Info, X } from "lucide-react";

interface MapToastProps {
  message: string | null;
  onDismiss: () => void;
}

export default function MapToast({ message, onDismiss }: MapToastProps) {
  if (!message) return null;

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[120] max-w-[92vw] sm:max-w-md animate-in fade-in slide-in-from-top-3 duration-200">
      <div className="bg-gray-900/95 backdrop-blur-md text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-2.5 text-sm">
        <Info className="w-4 h-4 text-blue-400 shrink-0" />
        <span className="leading-snug">{message}</span>
        <button
          onClick={onDismiss}
          className="text-gray-400 hover:text-white ml-1 shrink-0"
          aria-label="Đóng thông báo"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
