"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { Share2, Facebook, Twitter, Copy, Check, MessageCircle, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SITE_URL } from "@/lib/utils";

interface ProjectShareButtonProps {
  slug: string;
  title: string;
  /** Pass any changing query indicator (e.g., routeType) so URL stays in sync */
  urlSyncKey?: string;
}

export default function ProjectShareButton({
  slug,
  title,
  urlSyncKey,
}: ProjectShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(`${SITE_URL}/du-an/${slug}`);
  const menuRef = useRef<HTMLDivElement>(null);

  const syncCurrentUrl = useCallback(() => {
    if (typeof window !== "undefined") {
      setCurrentUrl(window.location.href);
    }
  }, []);

  useEffect(() => {
    syncCurrentUrl();
  }, [syncCurrentUrl, slug, urlSyncKey]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(title)}`,
    zalo: `https://zalo.me/share?url=${encodeURIComponent(currentUrl)}`,
  };

  const handleCopy = async () => {
    syncCurrentUrl();
    const urlToCopy = typeof window !== "undefined" ? window.location.href : currentUrl;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error("Copy failed", e);
    }
  };

  return (
    <div
      ref={menuRef}
      className="absolute top-3.5 sm:top-4 right-3.5 sm:right-4 z-20 flex flex-col items-center gap-2"
    >
      <button
        onClick={() => {
          syncCurrentUrl();
          setIsOpen((prev) => !prev);
        }}
        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl shadow-lg border backdrop-blur-md flex items-center justify-center transition-all z-10 ${
          isOpen
            ? "bg-blue-600 text-white border-blue-500"
            : "bg-white/95 text-gray-800 border-gray-200/80 hover:bg-gray-50 hover:text-blue-600"
        }`}
        title="Chia sẻ dự án"
        aria-label="Chia sẻ dự án"
      >
        <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>

      <div
        className={`flex flex-col gap-2 bg-white/80 backdrop-blur-md p-1.5 rounded-full border border-gray-200/70 shadow-lg transition-all duration-200 origin-top ${
          isOpen
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "-translate-y-3 opacity-0 pointer-events-none absolute top-12"
        }`}
      >
        <a
          href={shareLinks.facebook}
          target="_blank"
          rel="noopener noreferrer"
          className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
          title="Chia sẻ lên Facebook"
        >
          <Facebook className="w-4 h-4 fill-current" />
        </a>

        <a
          href={shareLinks.zalo}
          target="_blank"
          rel="noopener noreferrer"
          className="w-9 h-9 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
          title="Gửi Zalo"
        >
          <MessageCircle className="w-4 h-4 fill-current opacity-90" />
          <span className="sr-only">Zalo</span>
        </a>

        <a
          href={shareLinks.twitter}
          target="_blank"
          rel="noopener noreferrer"
          className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
          title="Chia sẻ X / Twitter"
        >
          <Twitter className="w-4 h-4 fill-current" />
        </a>

        <button
          onClick={handleCopy}
          className={`w-9 h-9 rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform ${
            copied ? "bg-green-500 text-white" : "bg-gray-600 text-white"
          }`}
          title="Sao chép đường dẫn"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>

        <button
          onClick={() => {
            syncCurrentUrl();
            setIsOpen(false);
            setShowQr(true);
          }}
          className="w-9 h-9 rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform bg-white text-gray-900 border border-gray-200"
          title="Chia sẻ qua Mã QR"
        >
          <QrCode className="w-4 h-4" />
        </button>
      </div>

      <Dialog open={showQr} onOpenChange={setShowQr}>
        <DialogContent
          aria-describedby={undefined}
          className="w-[90vw] max-w-sm bg-white border-0 shadow-2xl rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center gap-4"
        >
          <DialogTitle className="text-xl sm:text-2xl font-bold text-center text-gray-900">
            Quét Mã QR
          </DialogTitle>
          <p className="text-gray-500 text-sm text-center leading-relaxed px-2">
            Sử dụng camera hoặc ứng dụng Zalo để quét mã và mở{" "}
            <span className="font-semibold text-gray-800">{title}</span> lập tức.
          </p>
          <div className="p-4 bg-white rounded-2xl shadow-inner border border-gray-100 flex items-center justify-center mt-1">
            {currentUrl && (
              <QRCodeSVG
                value={currentUrl}
                size={200}
                level="M"
                includeMargin
                bgColor="#ffffff"
                fgColor="#0f172a"
              />
            )}
          </div>
          <p className="text-[11px] text-gray-400 truncate max-w-full px-2">
            {currentUrl}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
