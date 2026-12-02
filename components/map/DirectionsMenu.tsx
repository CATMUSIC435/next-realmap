"use client";
import { useState, useRef, useEffect } from "react";
import { Map as MapIcon, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DirectionsMenuProps {
  onOpenGoogleMaps: () => void;
  onOpenGrab?: () => void;
  onOpenXanhSM?: () => void;
}

export default function DirectionsMenu({
  onOpenGoogleMaps,
  onOpenGrab,
  onOpenXanhSM,
}: DirectionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <Button
        onClick={() => setIsOpen((v) => !v)}
        variant="outline"
        size="icon"
        title="Tùy chọn di chuyển (Google Maps / Grab / Xanh SM)"
        className="rounded-[10px] sm:rounded-xl h-9 w-9 sm:h-11 sm:w-11 border-gray-200 hover:bg-green-50 hover:text-green-600 hover:border-green-200 relative"
      >
        <MapIcon className="w-4 h-4 sm:w-5 sm:h-5" />
        <span className="absolute -bottom-1 -right-1 bg-white rounded-full border border-gray-200 shadow-sm w-4 h-4 flex items-center justify-center">
          <ChevronUp
            className={`w-3 h-3 text-gray-500 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </Button>

      {isOpen && (
        <div className="absolute bottom-[calc(100%+0.5rem)] right-0 w-48 bg-white rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] border border-gray-100 overflow-hidden z-50 animate-in slide-in-from-bottom-2 fade-in duration-150">
          <div className="flex flex-col py-1.5">
            {onOpenGrab && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenGrab();
                }}
                className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-green-50 text-left transition-colors w-full"
              >
                <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                  <span className="text-green-600 font-bold text-[13px]">G</span>
                </div>
                <span className="text-sm font-medium text-gray-700">Đặt Grab</span>
              </button>
            )}

            {onOpenXanhSM && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenXanhSM();
                }}
                className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-cyan-50 text-left transition-colors w-full"
              >
                <div className="w-7 h-7 rounded-full bg-cyan-100 flex items-center justify-center shrink-0">
                  <span className="text-cyan-600 font-bold text-[13px]">X</span>
                </div>
                <span className="text-sm font-medium text-gray-700">Đặt Xanh SM</span>
              </button>
            )}

            <div className="h-px bg-gray-100 my-1 mx-3" />

            <button
              onClick={() => {
                setIsOpen(false);
                onOpenGoogleMaps();
              }}
              className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-blue-50 text-left transition-colors w-full"
            >
              <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <MapIcon className="w-4 h-4 text-blue-600" />
              </div>
              <span className="text-sm font-medium text-gray-700">Google Maps</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
