"use client";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ExternalLink, Loader2, View } from "lucide-react";

interface VirtualTour360ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url?: string;
  projectTitle: string;
}

export default function VirtualTour360Modal({
  open,
  onOpenChange,
  url,
  projectTitle,
}: VirtualTour360ModalProps) {
  const [loaded, setLoaded] = useState(false);

  if (!url) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setLoaded(false);
        onOpenChange(next);
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="w-[98vw] max-w-6xl h-[88vh] p-0 overflow-hidden bg-gray-950 border border-white/15 rounded-2xl shadow-2xl flex flex-col gap-0"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-gray-900/95 border-b border-white/10 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <View className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-sm sm:text-base font-bold truncate">
                Tham quan thực tế ảo 360° — {projectTitle}
              </DialogTitle>
              <p className="text-[11px] text-gray-400 truncate">
                Kéo xoay để khám phá toàn cảnh dự án &amp; nhà mẫu
              </p>
            </div>
          </div>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mr-8 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors shrink-0"
          >
            Mở tab mới <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="relative flex-1 w-full bg-black">
          {!loaded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80 z-10 pointer-events-none">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
              <span className="text-sm font-medium">Đang tải không gian 360°...</span>
            </div>
          )}
          <iframe
            src={url}
            title={`Virtual Tour 360 ${projectTitle}`}
            onLoad={() => setLoaded(true)}
            allow="xr-spatial-tracking; gyroscope; accelerometer; fullscreen; autoplay"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
