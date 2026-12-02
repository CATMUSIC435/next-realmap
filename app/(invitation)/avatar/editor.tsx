"use client";

import React, { useState, useRef, useEffect, ChangeEvent, DragEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  FlipHorizontal2,
  Sparkles,
  Move,
  ImagePlus,
  RefreshCw,
  Check,
  Loader2,
  SlidersHorizontal,
  Download,
} from "lucide-react";
import ShareFooter from "@/components/atoms/share-footer";
import SuccessModal from "@/components/atoms/success-modal";
import { getProxyImage } from "@/app/actions";

interface InitialTemplate {
  title?: string;
  content?: string;
  image?: string;
  rawImageUrl?: string;
  slug?: string;
}

interface SiblingTemplate {
  slug: string;
  title: string;
  content: string;
  image_url: string;
}

export default function AvatarMergeEditor({
  initialTemplate,
  allTemplates = [],
}: {
  initialTemplate?: InitialTemplate | null;
  allTemplates?: SiblingTemplate[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeSlug, setActiveSlug] = useState<string>(initialTemplate?.slug || "");
  const [templateInfo, setTemplateInfo] = useState<{ title?: string; content?: string }>({
    title: initialTemplate?.title,
    content: initialTemplate?.content,
  });

  const [frameImg, setFrameImg] = useState<HTMLImageElement | null>(null);
  const [isLoadingFrame, setIsLoadingFrame] = useState<boolean>(true);
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  const [avatarImg, setAvatarImg] = useState<HTMLImageElement | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Popup states
  const [showPopup, setShowPopup] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // Intuitive transformation states:
  // zoom: 50%..300% relative to auto-fitted cover size (100 = fills frame cleanly!)
  const [x, setX] = useState(50);
  const [y, setY] = useState(46);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);

  // Pointer drag & pinch state
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const activePointers = useRef<{ [pointerId: number]: { x: number; y: number } }>({});
  const initialPinchDistance = useRef<number | null>(null);
  const initialPinchZoom = useRef<number>(100);

  // Cache proxied frame data URLs for instant switching without re-downloading
  const frameCache = useRef<Record<string, string>>(
    initialTemplate?.slug && initialTemplate?.image
      ? { [initialTemplate.slug]: initialTemplate.image }
      : {}
  );

  const loadFrameImageFromSrc = (src: string) => {
    setIsLoadingFrame(true);
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      setFrameImg(img);
      setIsLoadingFrame(false);
    };
    img.onerror = () => {
      setIsLoadingFrame(false);
    };
    img.src = src;
  };

  // Initial template load
  useEffect(() => {
    if (initialTemplate?.image) {
      loadFrameImageFromSrc(initialTemplate.image);
    } else {
      setIsLoadingFrame(false);
    }
  }, [initialTemplate?.image]);

  // Switch campaign frame in-place while keeping user's uploaded photo!
  const handleSwitchTemplate = async (tpl: SiblingTemplate) => {
    if (tpl.slug === activeSlug) return;
    setActiveSlug(tpl.slug);
    setTemplateInfo({ title: tpl.title, content: tpl.content });

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/avatar/${tpl.slug}`);
      document.title = `Tạo Avatar - ${tpl.title} | DXMD Vietnam`;
    }

    if (frameCache.current[tpl.slug]) {
      loadFrameImageFromSrc(frameCache.current[tpl.slug]);
      return;
    }

    setIsLoadingFrame(true);
    try {
      const proxied = await getProxyImage(tpl.image_url);
      frameCache.current[tpl.slug] = proxied;
      loadFrameImageFromSrc(proxied);
    } catch {
      loadFrameImageFromSrc(tpl.image_url);
    }
  };

  // Load user's avatar photo with automatic framing reset
  const loadAvatarFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        setAvatarSrc(src);
        setAvatarImg(img);
        // Auto-center nicely inside circular cutout
        setX(50);
        setY(46);
        setZoom(100);
        setRotation(0);
        setFlipH(false);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadAvatarFile(file);
    // Allow re-selecting the same file later
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadAvatarFile(file);
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  // Draw on high-res canvas (auto-fit cover scale!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (frameImg) {
      // Export at least 1080px crisp square when frame is smaller (e.g., 540/600px)
      const exportSize = Math.max(frameImg.width, frameImg.height, 1080);
      canvas.width = exportSize;
      canvas.height = exportSize;

      // Clean white/light backdrop behind transparent circle
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (avatarImg) {
        ctx.save();

        // Auto-fit base scale: cover the square canvas smoothly at zoom = 100%
        const coverScale = Math.max(
          canvas.width / avatarImg.width,
          canvas.height / avatarImg.height
        );
        const effectiveScale = coverScale * (zoom / 100);
        const avatarWidth = avatarImg.width * effectiveScale;
        const avatarHeight = avatarImg.height * effectiveScale;

        const mappedX = (x / 100) * canvas.width;
        const mappedY = (y / 100) * canvas.height;

        ctx.translate(mappedX, mappedY);
        ctx.rotate((rotation * Math.PI) / 180);
        if (flipH) ctx.scale(-1, 1);

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(
          avatarImg,
          -avatarWidth / 2,
          -avatarHeight / 2,
          avatarWidth,
          avatarHeight
        );

        ctx.restore();
      }

      // Draw campaign frame overlay on top
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
    } else {
      canvas.width = 800;
      canvas.height = 800;
      ctx.fillStyle = "#0e1e2e";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, [frameImg, avatarImg, x, y, zoom, rotation, flipH]);

  // Pointer drag to pan + 2-finger pinch to zoom
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!avatarImg) {
      openFilePicker();
      return;
    }

    activePointers.current[e.pointerId] = { x: e.clientX, y: e.clientY };
    const pointers = Object.values(activePointers.current);

    if (pointers.length === 1) {
      isDragging.current = true;
      lastPos.current = { x: e.clientX, y: e.clientY };
    } else if (pointers.length === 2) {
      isDragging.current = false;
      const dist = Math.hypot(pointers[0].x - pointers[1].x, pointers[0].y - pointers[1].y);
      initialPinchDistance.current = dist;
      initialPinchZoom.current = zoom;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!avatarImg || !canvasRef.current || !frameImg) return;

    if (activePointers.current[e.pointerId]) {
      activePointers.current[e.pointerId] = { x: e.clientX, y: e.clientY };
    }

    const pointers = Object.values(activePointers.current);

    if (pointers.length === 1 && isDragging.current) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      const rect = canvasRef.current.getBoundingClientRect();

      setX((prev) => prev + (dx / rect.width) * 100);
      setY((prev) => prev + (dy / rect.height) * 100);
      lastPos.current = { x: e.clientX, y: e.clientY };
    } else if (
      pointers.length === 2 &&
      initialPinchDistance.current !== null &&
      initialPinchDistance.current > 0
    ) {
      const dist = Math.hypot(pointers[0].x - pointers[1].x, pointers[0].y - pointers[1].y);
      const scaleFactor = dist / initialPinchDistance.current;
      const nextZoom = Math.min(300, Math.max(40, Math.round(initialPinchZoom.current * scaleFactor)));
      setZoom(nextZoom);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    delete activePointers.current[e.pointerId];
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const pointers = Object.values(activePointers.current);
    if (pointers.length < 2) initialPinchDistance.current = null;
    if (pointers.length === 1) {
      isDragging.current = true;
      lastPos.current = { x: pointers[0].x, y: pointers[0].y };
    } else if (pointers.length === 0) {
      isDragging.current = false;
    }
  };

  // Mouse wheel zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {
      if (!avatarImg) return;
      e.preventDefault();
      const step = e.deltaY > 0 ? -8 : 8;
      setZoom((prev) => Math.min(300, Math.max(40, prev + step)));
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [avatarImg]);

  const handleGenerate = () => {
    const canvas = canvasRef.current;
    if (!canvas || !frameImg) return;
    if (!avatarImg) {
      openFilePicker();
      return;
    }

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setGeneratedImage(dataUrl);
    setShowPopup(true);
  };

  const handleDirectDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !frameImg || !avatarImg) {
      openFilePicker();
      return;
    }
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${activeSlug || "dxmd-avatar"}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetAdjustments = () => {
    setX(50);
    setY(46);
    setZoom(100);
    setRotation(0);
    setFlipH(false);
  };

  const rotateBy = (delta: number) => {
    setRotation((prev) => {
      let next = prev + delta;
      if (next > 180) next -= 360;
      if (next < -180) next += 360;
      return next;
    });
  };

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-transparent px-3 sm:px-6 pt-4 sm:pt-6 font-sans flex flex-col">
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Popup Modal */}
      <SuccessModal
        showPopup={showPopup}
        setShowPopup={setShowPopup}
        generatedImage={generatedImage}
        fileName={activeSlug ? `${activeSlug}-avatar.jpg` : "dxmd-avatar.jpg"}
      />

      <div className="max-w-6xl mx-auto space-y-5 w-full flex-1">
        {/* Compact Top Bar: Back + Active Campaign Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/avatar"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-[#e2c28d] bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Tất cả khung</span>
            </Link>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-bold text-white uppercase font-avo-bold truncate">
                {templateInfo.title || "Tạo Avatar Chiến Dịch"}
              </h1>
              {templateInfo.content && (
                <p className="text-xs text-gray-400 truncate hidden md:block">
                  {templateInfo.content}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-[#c19d68]" />
              <span>{avatarSrc ? "Đổi ảnh khác" : "Chọn ảnh của bạn"}</span>
            </button>
          </div>
        </div>

        {/* Main Studio Grid: Preview prominent + intuitive tools */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
          {/* Interactive Preview Column (First on Mobile, Left/Main on Desktop) */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className={`bg-[#0e1e2e]/90 border rounded-2xl overflow-hidden shadow-2xl relative p-3 sm:p-5 flex flex-col items-center justify-center transition-colors ${
                isDragOver ? "border-[#c19d68] bg-[#c19d68]/10" : "border-white/10"
              }`}
            >
              <div
                className="relative w-full max-w-[480px] aspect-square flex items-center justify-center rounded-xl overflow-hidden touch-none ring-1 ring-[#c19d68]/30 bg-[#09131d] select-none"
              >
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`w-full h-full object-contain ${
                    avatarImg ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
                  }`}
                />

                {/* Loading frame spinner */}
                {isLoadingFrame && (
                  <div className="absolute inset-0 bg-[#0a1520]/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-20">
                    <Loader2 className="w-8 h-8 text-[#c19d68] animate-spin" />
                    <span className="text-xs text-gray-300 font-medium">Đang tải khung chiến dịch...</span>
                  </div>
                )}

                {/* Direct click/drop invitation overlay when no avatar uploaded yet */}
                {!isLoadingFrame && !avatarImg && (
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center group"
                    aria-label="Chọn ảnh đại diện để ghép vào khung"
                  >
                    <div className="flex flex-col items-center gap-2 px-5 py-4 rounded-2xl bg-[#0a1520]/80 group-hover:bg-[#0a1520]/90 border border-[#c19d68]/60 shadow-2xl backdrop-blur-md transition-all group-hover:scale-105">
                      <div className="w-11 h-11 rounded-full bg-[#c19d68] text-[#0a1520] flex items-center justify-center shadow-lg">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-white">
                        Chạm để chọn ảnh của bạn
                      </span>
                      <span className="text-[11px] text-gray-300">
                        hoặc kéo thả ảnh vào đây
                      </span>
                    </div>
                  </button>
                )}
              </div>

              {/* Quick Touch Toolbar right underneath the Canvas */}
              <div className="mt-3.5 w-full max-w-[480px] flex flex-wrap items-center justify-between gap-2 bg-[#09131d]/80 border border-white/10 rounded-xl px-2.5 py-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!avatarImg}
                    onClick={() => setZoom((z) => Math.max(40, z - 10))}
                    className="p-2 rounded-lg text-gray-200 hover:bg-white/10 hover:text-[#e2c28d] disabled:opacity-35 transition-colors"
                    title="Thu nhỏ (-10%)"
                    aria-label="Thu nhỏ"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-semibold text-[#e2c28d] min-w-[42px] text-center tabular-nums">
                    {zoom}%
                  </span>
                  <button
                    type="button"
                    disabled={!avatarImg}
                    onClick={() => setZoom((z) => Math.min(300, z + 10))}
                    className="p-2 rounded-lg text-gray-200 hover:bg-white/10 hover:text-[#e2c28d] disabled:opacity-35 transition-colors"
                    title="Phóng to (+10%)"
                    aria-label="Phóng to"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <div className="h-5 w-px bg-white/10 hidden sm:block" />

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!avatarImg}
                    onClick={() => rotateBy(-90)}
                    className="p-2 rounded-lg text-gray-200 hover:bg-white/10 hover:text-[#e2c28d] disabled:opacity-35 transition-colors"
                    title="Xoay trái 90°"
                    aria-label="Xoay trái 90 độ"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!avatarImg}
                    onClick={() => rotateBy(90)}
                    className="p-2 rounded-lg text-gray-200 hover:bg-white/10 hover:text-[#e2c28d] disabled:opacity-35 transition-colors"
                    title="Xoay phải 90°"
                    aria-label="Xoay phải 90 độ"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!avatarImg}
                    onClick={() => setFlipH((f) => !f)}
                    className={`p-2 rounded-lg transition-colors disabled:opacity-35 ${
                      flipH
                        ? "bg-[#c19d68]/25 text-[#e2c28d]"
                        : "text-gray-200 hover:bg-white/10 hover:text-[#e2c28d]"
                    }`}
                    title="Lật ngang"
                    aria-label="Lật ngang"
                  >
                    <FlipHorizontal2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!avatarImg}
                    onClick={resetAdjustments}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-gray-300 hover:bg-white/10 hover:text-white disabled:opacity-35 transition-colors"
                    title="Căn giữa & đặt lại mặc định"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Căn giữa</span>
                  </button>
                </div>
              </div>

              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-gray-400 text-center">
                <Move className="w-3.5 h-3.5 text-[#c19d68] shrink-0" />
                <span>
                  {avatarImg
                    ? "Kéo trực tiếp trên ảnh để căn khuôn mặt • Cuộn chuột hoặc chụm 2 ngón để thu phóng"
                    : "Ảnh của bạn sẽ tự động căn vừa khít vào giữa khung sau khi chọn"}
                </span>
              </p>
            </div>
          </div>

          {/* Right Controls & Quick Frame Switcher */}
          <div className="lg:col-span-5 space-y-4">
            {/* Step 1 + Primary Actions */}
            <div className="bg-[#0e1e2e]/90 border border-white/10 p-5 rounded-2xl shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#c19d68] text-[#0a1520] text-xs font-bold flex items-center justify-center">
                    1
                  </span>
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                    Ảnh đại diện của bạn
                  </h2>
                </div>
                {avatarImg && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                    <Check className="w-3.5 h-3.5" /> Đã tải ảnh
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={openFilePicker}
                className="flex items-center justify-center gap-3 w-full px-4 py-3.5 border border-dashed border-[#c19d68]/50 rounded-xl hover:border-[#c19d68] hover:bg-[#c19d68]/10 transition-all cursor-pointer bg-[#09131d]/70 text-left group"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt="Ảnh đã chọn"
                    className="w-11 h-11 rounded-lg object-cover border border-white/20 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-[#c19d68]/15 text-[#e2c28d] flex items-center justify-center shrink-0 group-hover:bg-[#c19d68]/25 transition-colors">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white group-hover:text-[#e2c28d] transition-colors">
                    {avatarSrc ? "Đổi ảnh đại diện khác" : "Chọn ảnh từ máy / điện thoại"}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Tự động căn giữa đẹp mắt • Hỗ trợ JPG, PNG, WebP
                  </p>
                </div>
              </button>

              {/* Step 2: Fine Sliders */}
              <div
                className={`pt-3 border-t border-white/10 space-y-3.5 transition-opacity ${
                  !avatarImg ? "opacity-45 pointer-events-none" : "opacity-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#c19d68]/20 text-[#e2c28d] border border-[#c19d68]/40 text-xs font-bold flex items-center justify-center">
                      2
                    </span>
                    <h2 className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#c19d68]" />
                      Tinh chỉnh mượt
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={resetAdjustments}
                    className="text-[11px] font-semibold text-gray-400 hover:text-[#e2c28d] transition-colors"
                  >
                    Đặt lại
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-300">Thu phóng</span>
                    <span className="text-[#e2c28d] font-semibold tabular-nums">{zoom}%</span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="300"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-[#c19d68]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-300">Xoay nghiêng</span>
                    <span className="text-[#e2c28d] font-semibold tabular-nums">{rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-[#c19d68]"
                  />
                </div>
              </div>

              {/* Step 3: Download / Generate CTA */}
              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!frameImg || isLoadingFrame}
                  className="flex w-full justify-center items-center gap-2 px-5 py-3.5 bg-gradient-to-r from-[#c19d68] to-[#d4b079] hover:from-[#d4b079] hover:to-[#e2c28d] disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-[#0a1520] font-bold rounded-xl transition-all shadow-lg shadow-[#c19d68]/20 active:scale-[0.98] uppercase tracking-wider text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{avatarImg ? "Hoàn tất & Lưu Avatar" : "Chọn ảnh để bắt đầu"}</span>
                </button>

                {avatarImg && (
                  <button
                    type="button"
                    onClick={handleDirectDownload}
                    className="flex w-full justify-center items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-gray-200 hover:text-white border border-white/10 font-semibold rounded-xl transition-colors text-xs"
                  >
                    <Download className="w-3.5 h-3.5 text-[#c19d68]" />
                    <span>Tải nhanh file JPG (1080×1080px)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick In-Place Frame Switcher (keeps user's uploaded selfie!) */}
            {allTemplates.length > 1 && (
              <div className="bg-[#0e1e2e]/90 border border-white/10 p-4 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Đổi nhanh khung chiến dịch
                  </h3>
                  <span className="text-[11px] text-gray-400">Giữ nguyên ảnh của bạn</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {allTemplates.map((tpl) => {
                    const isActive = tpl.slug === activeSlug;
                    return (
                      <button
                        key={tpl.slug}
                        type="button"
                        onClick={() => handleSwitchTemplate(tpl)}
                        title={tpl.title}
                        className={`group relative aspect-square rounded-xl overflow-hidden bg-[#09131d] p-1 border-2 transition-all ${
                          isActive
                            ? "border-[#c19d68] ring-2 ring-[#c19d68]/30 scale-[1.02]"
                            : "border-white/10 hover:border-white/35 opacity-80 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={tpl.image_url}
                          alt={tpl.title}
                          loading="lazy"
                          className="w-full h-full object-contain rounded-lg"
                        />
                        {isActive && (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#c19d68] text-[#0a1520] flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ShareFooter />
    </div>
  );
}
