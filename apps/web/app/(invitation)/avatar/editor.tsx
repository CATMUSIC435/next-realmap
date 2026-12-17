"use client";

import React, { useState, useRef, useEffect, useCallback, ChangeEvent, DragEvent } from "react";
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
  SlidersHorizontal,
  Download,
} from "lucide-react";
import ShareFooter from "@/components/atoms/share-footer";
import SuccessModal from "@/components/atoms/success-modal";

interface InitialTemplate {
  title?: string;
  content?: string;
  image?: string;
  slug?: string;
}

interface SiblingTemplate {
  slug: string;
  title: string;
  content: string;
  image_url: string;
}

interface TransformState {
  x: number;
  y: number;
  zoom: number;
  rotation: number;
  flipH: boolean;
}

const DEFAULT_TRANSFORM: TransformState = {
  x: 50,
  y: 46,
  zoom: 100,
  rotation: 0,
  flipH: false,
};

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
  const [activeFrameUrl, setActiveFrameUrl] = useState<string>(initialTemplate?.image || "");
  const [templateInfo, setTemplateInfo] = useState<{ title?: string; content?: string }>({
    title: initialTemplate?.title,
    content: initialTemplate?.content,
  });

  const [frameReady, setFrameReady] = useState<boolean>(false);
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  const [hasAvatar, setHasAvatar] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Popup states
  const [showPopup, setShowPopup] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // UI display states (sliders & badges)
  const [zoom, setZoom] = useState(DEFAULT_TRANSFORM.zoom);
  const [rotation, setRotation] = useState(DEFAULT_TRANSFORM.rotation);
  const [flipH, setFlipH] = useState(DEFAULT_TRANSFORM.flipH);

  // High-frequency refs for buttery 60fps canvas rendering without React re-render stutter
  const transformRef = useRef<TransformState>({ ...DEFAULT_TRANSFORM });
  const frameImgRef = useRef<HTMLImageElement | null>(null);
  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const loadedFramesRef = useRef<Map<string, HTMLImageElement>>(new Map());

  // Pointer drag & pinch refs
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const activePointers = useRef<{ [pointerId: number]: { x: number; y: number } }>({});
  const initialPinchDistance = useRef<number | null>(null);
  const initialPinchZoom = useRef<number>(100);

  // Draw canvas on RAF without reallocating backing buffer on drag
  const drawNow = useCallback(() => {
    rafIdRef.current = null;
    const canvas = canvasRef.current;
    const frameImg = frameImgRef.current;
    if (!canvas || !frameImg) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const targetSize = Math.max(frameImg.naturalWidth || 1080, frameImg.naturalHeight || 1080, 1080);
    if (canvas.width !== targetSize || canvas.height !== targetSize) {
      canvas.width = targetSize;
      canvas.height = targetSize;
    }

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const avatarImg = avatarImgRef.current;
    if (avatarImg) {
      const { x, y, zoom: curZoom, rotation: curRot, flipH: curFlip } = transformRef.current;
      ctx.save();

      const coverScale = Math.max(
        canvas.width / avatarImg.naturalWidth,
        canvas.height / avatarImg.naturalHeight
      );
      const effectiveScale = coverScale * (curZoom / 100);
      const avatarWidth = avatarImg.naturalWidth * effectiveScale;
      const avatarHeight = avatarImg.naturalHeight * effectiveScale;

      ctx.translate((x / 100) * canvas.width, (y / 100) * canvas.height);
      if (curRot !== 0) ctx.rotate((curRot * Math.PI) / 180);
      if (curFlip) ctx.scale(-1, 1);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(avatarImg, -avatarWidth / 2, -avatarHeight / 2, avatarWidth, avatarHeight);
      ctx.restore();
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
  }, []);

  const scheduleDraw = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(drawNow);
  }, [drawNow]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // Load frame image with in-memory HTMLImageElement cache (instant 0ms switch!)
  const activateFrameUrl = useCallback(
    (url: string) => {
      if (!url) return;
      setActiveFrameUrl(url);

      const cached = loadedFramesRef.current.get(url);
      if (cached && cached.complete && cached.naturalWidth > 0) {
        frameImgRef.current = cached;
        setFrameReady(true);
        scheduleDraw();
        return;
      }

      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        loadedFramesRef.current.set(url, img);
        // Only apply if this URL is still active
        frameImgRef.current = img;
        setFrameReady(true);
        scheduleDraw();
      };
      img.src = url;
    },
    [scheduleDraw]
  );

  // Load initial frame immediately on mount
  useEffect(() => {
    const url = initialTemplate?.image;
    if (!url) return;
    const rafId = window.requestAnimationFrame(() => {
      activateFrameUrl(url);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [initialTemplate?.image, activateFrameUrl]);

  // Quietly preload sibling frames in idle time so frame switching is 0ms instant
  useEffect(() => {
    if (allTemplates.length <= 1) return;
    const preload = () => {
      for (const tpl of allTemplates) {
        if (!tpl.image_url || loadedFramesRef.current.has(tpl.image_url)) continue;
        const img = new window.Image();
        img.decoding = "async";
        img.onload = () => loadedFramesRef.current.set(tpl.image_url, img);
        img.src = tpl.image_url;
      }
    };
    const timer = window.setTimeout(preload, 350);
    return () => window.clearTimeout(timer);
  }, [allTemplates]);

  // Sync document.title & URL when switching templates in-place
  useEffect(() => {
    if (templateInfo.title) {
      document.title = `Tạo Avatar - ${templateInfo.title} | DXMD Vietnam`;
    }
    if (activeSlug && window.location.pathname !== `/avatar/${activeSlug}`) {
      window.history.replaceState(null, "", `/avatar/${activeSlug}`);
    }
  }, [activeSlug, templateInfo.title]);

  // Switch campaign frame in-place while keeping user's uploaded photo!
  const handleSwitchTemplate = (tpl: SiblingTemplate) => {
    if (tpl.slug === activeSlug) return;
    setActiveSlug(tpl.slug);
    setTemplateInfo({ title: tpl.title, content: tpl.content });

    if (tpl.image_url) {
      activateFrameUrl(tpl.image_url);
    }
  };

  // Load user's avatar photo with automatic framing reset
  const loadAvatarFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => {
      if (avatarSrc && avatarSrc.startsWith("blob:")) {
        URL.revokeObjectURL(avatarSrc);
      }
      avatarImgRef.current = img;
      setAvatarSrc(objectUrl);
      setHasAvatar(true);

      transformRef.current = { ...DEFAULT_TRANSFORM };
      setZoom(DEFAULT_TRANSFORM.zoom);
      setRotation(DEFAULT_TRANSFORM.rotation);
      setFlipH(DEFAULT_TRANSFORM.flipH);
      scheduleDraw();
    };
    img.src = objectUrl;
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadAvatarFile(file);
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

  const updateZoom = useCallback(
    (nextZoom: number) => {
      const clamped = Math.min(300, Math.max(40, Math.round(nextZoom)));
      transformRef.current.zoom = clamped;
      setZoom(clamped);
      scheduleDraw();
    },
    [scheduleDraw]
  );

  const updateRotation = useCallback(
    (nextRot: number) => {
      let normalized = nextRot;
      if (normalized > 180) normalized -= 360;
      if (normalized < -180) normalized += 360;
      transformRef.current.rotation = normalized;
      setRotation(normalized);
      scheduleDraw();
    },
    [scheduleDraw]
  );

  const toggleFlipH = () => {
    const next = !transformRef.current.flipH;
    transformRef.current.flipH = next;
    setFlipH(next);
    scheduleDraw();
  };

  const resetAdjustments = () => {
    transformRef.current = { ...DEFAULT_TRANSFORM };
    setZoom(DEFAULT_TRANSFORM.zoom);
    setRotation(DEFAULT_TRANSFORM.rotation);
    setFlipH(DEFAULT_TRANSFORM.flipH);
    scheduleDraw();
  };

  // Pointer drag to pan + 2-finger pinch to zoom (zero React re-renders during drag!)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!avatarImgRef.current) {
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
      initialPinchZoom.current = transformRef.current.zoom;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!avatarImgRef.current || !canvasRef.current || !frameImgRef.current) return;

    if (activePointers.current[e.pointerId]) {
      activePointers.current[e.pointerId] = { x: e.clientX, y: e.clientY };
    }

    const pointers = Object.values(activePointers.current);

    if (pointers.length === 1 && isDragging.current) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      const rect = canvasRef.current.getBoundingClientRect();

      transformRef.current.x += (dx / rect.width) * 100;
      transformRef.current.y += (dy / rect.height) * 100;
      lastPos.current = { x: e.clientX, y: e.clientY };
      scheduleDraw();
    } else if (
      pointers.length === 2 &&
      initialPinchDistance.current !== null &&
      initialPinchDistance.current > 0
    ) {
      const dist = Math.hypot(pointers[0].x - pointers[1].x, pointers[0].y - pointers[1].y);
      const scaleFactor = dist / initialPinchDistance.current;
      updateZoom(initialPinchZoom.current * scaleFactor);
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
      if (!avatarImgRef.current) return;
      e.preventDefault();
      const step = e.deltaY > 0 ? -8 : 8;
      updateZoom(transformRef.current.zoom + step);
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [updateZoom]);

  const handleGenerate = () => {
    const canvas = canvasRef.current;
    if (!canvas || !frameImgRef.current) return;
    if (!avatarImgRef.current) {
      openFilePicker();
      return;
    }

    drawNow();
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setGeneratedImage(dataUrl);
    setShowPopup(true);
  };

  const handleDirectDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !frameImgRef.current || !avatarImgRef.current) {
      openFilePicker();
      return;
    }
    drawNow();
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${activeSlug || "dxmd-avatar"}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-transparent px-3 sm:px-6 pt-4 sm:pt-6 font-sans flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <SuccessModal
        showPopup={showPopup}
        setShowPopup={setShowPopup}
        generatedImage={generatedImage}
        fileName={activeSlug ? `${activeSlug}-avatar.jpg` : "dxmd-avatar.jpg"}
      />

      <div className="max-w-6xl mx-auto space-y-5 w-full flex-1">
        {/* Compact Top Bar */}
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
              <h1 className="text-sm sm:text-lg font-extrabold text-white uppercase tracking-tight truncate">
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
              <span>{hasAvatar ? "Đổi ảnh khác" : "Chọn ảnh của bạn"}</span>
            </button>
          </div>
        </div>

        {/* Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
          {/* Interactive Preview Column */}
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
              <div className="relative w-full max-w-[480px] aspect-square flex items-center justify-center rounded-xl overflow-hidden touch-none ring-1 ring-[#c19d68]/30 bg-[#f8fafc] select-none">
                {/* Instant browser-cached preview image before canvas paints (0ms flash!) */}
                {activeFrameUrl && !frameReady && (
                  <img
                    src={activeFrameUrl}
                    alt={templateInfo.title || "Khung avatar"}
                    fetchPriority="high"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  />
                )}

                <canvas
                  ref={canvasRef}
                  width={1080}
                  height={1080}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`relative z-10 w-full h-full object-contain ${
                    frameReady ? "opacity-100" : "opacity-0"
                  } ${hasAvatar ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
                />

                {/* Direct click/drop invitation overlay when no avatar uploaded yet */}
                {!hasAvatar && (
                  <button
                    type="button"
                    onClick={openFilePicker}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center group"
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

              {/* Quick Touch Toolbar */}
              <div className="mt-3.5 w-full max-w-[480px] flex flex-wrap items-center justify-between gap-2 bg-[#09131d]/80 border border-white/10 rounded-xl px-2.5 py-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!hasAvatar}
                    onClick={() => updateZoom(transformRef.current.zoom - 10)}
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
                    disabled={!hasAvatar}
                    onClick={() => updateZoom(transformRef.current.zoom + 10)}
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
                    disabled={!hasAvatar}
                    onClick={() => updateRotation(transformRef.current.rotation - 90)}
                    className="p-2 rounded-lg text-gray-200 hover:bg-white/10 hover:text-[#e2c28d] disabled:opacity-35 transition-colors"
                    title="Xoay trái 90°"
                    aria-label="Xoay trái 90 độ"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!hasAvatar}
                    onClick={() => updateRotation(transformRef.current.rotation + 90)}
                    className="p-2 rounded-lg text-gray-200 hover:bg-white/10 hover:text-[#e2c28d] disabled:opacity-35 transition-colors"
                    title="Xoay phải 90°"
                    aria-label="Xoay phải 90 độ"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!hasAvatar}
                    onClick={toggleFlipH}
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
                    disabled={!hasAvatar}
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
                  {hasAvatar
                    ? "Kéo trực tiếp trên ảnh để căn khuôn mặt • Cuộn chuột hoặc chụm 2 ngón để thu phóng"
                    : "Ảnh của bạn sẽ tự động căn vừa khít vào giữa khung sau khi chọn"}
                </span>
              </p>
            </div>
          </div>

          {/* Right Controls & Quick Frame Switcher */}
          <div className="lg:col-span-5 space-y-4">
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
                {hasAvatar && (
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
                    {hasAvatar ? "Đổi ảnh đại diện khác" : "Chọn ảnh từ máy / điện thoại"}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Tự động căn giữa đẹp mắt • Hỗ trợ JPG, PNG, WebP
                  </p>
                </div>
              </button>

              {/* Step 2: Smooth Sliders */}
              <div
                className={`pt-3 border-t border-white/10 space-y-3.5 transition-opacity ${
                  !hasAvatar ? "opacity-45 pointer-events-none" : "opacity-100"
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
                    onChange={(e) => updateZoom(Number(e.target.value))}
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
                    onChange={(e) => updateRotation(Number(e.target.value))}
                    className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-[#c19d68]"
                  />
                </div>
              </div>

              {/* Step 3: Download CTA */}
              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!frameReady}
                  className="flex w-full justify-center items-center gap-2 px-5 py-3.5 bg-gradient-to-r from-[#c19d68] to-[#d4b079] hover:from-[#d4b079] hover:to-[#e2c28d] disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-[#0a1520] font-bold rounded-xl transition-all shadow-lg shadow-[#c19d68]/20 active:scale-[0.98] uppercase tracking-wider text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{hasAvatar ? "Hoàn tất & Lưu Avatar" : "Chọn ảnh để bắt đầu"}</span>
                </button>

                {hasAvatar && (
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

            {/* Instant 0ms Frame Switcher */}
            {allTemplates.length > 1 && (
              <div className="bg-[#0e1e2e]/90 border border-white/10 p-4 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Đổi nhanh khung chiến dịch
                  </h3>
                  <span className="text-[11px] text-gray-400">Chuyển tức thì 0ms</span>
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
                          loading="eager"
                          decoding="async"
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
