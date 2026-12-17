"use client";

import { X, Download } from "lucide-react";

interface SuccessModalProps {
  showPopup: boolean;
  setShowPopup: (show: boolean) => void;
  generatedImage: string | null;
  fileName?: string;
}

export default function SuccessModal({ showPopup, setShowPopup, generatedImage, fileName }: SuccessModalProps) {
  if (!showPopup || !generatedImage) return null;

  const handleDownload = async () => {
    // Thử sử dụng Web Share API (đặc biệt hữu ích cho iOS để lưu thẳng vào Ảnh)
    if (navigator.share && generatedImage) {
      try {
        const res = await fetch(generatedImage);
        const blob = await res.blob();
        const file = new File([blob], fileName || "avatar.jpg", { type: "image/jpeg" });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'Avatar',
          });
          setShowPopup(false);
          return;
        }
      } catch (error) {
        console.error("Lỗi khi chia sẻ/lưu ảnh:", error);
      }
    }

    // Fallback: Tải xuống thông thường cho PC / Android
    const link = document.createElement('a');
    link.href = generatedImage!;
    link.download = fileName || "avatar.jpg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowPopup(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md transition-all"
      onClick={() => setShowPopup(false)}
    >
      <div
        className="bg-[#0e1e2e] border border-[#c19d68]/40 p-6 sm:p-8 rounded-3xl max-w-md w-full shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setShowPopup(false)}
          aria-label="Đóng"
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex justify-center mb-3">
          <img src="/dxmd-mark.png" alt="DXMD" className="w-10 h-10 object-contain" />
        </div>
        <h3 className="text-lg sm:text-xl font-bold text-[#e2c28d] mb-4 text-center uppercase tracking-wider">
          Avatar của bạn đã sẵn sàng!
        </h3>

        <div className="bg-[#09131d] rounded-2xl overflow-hidden mb-6 flex justify-center p-3 border border-white/10 relative">
          <img src={generatedImage} alt="Avatar hoàn chỉnh" className="max-h-[48vh] object-contain rounded-xl shadow-2xl" />
          <div className="absolute bottom-3 left-0 right-0 text-center pointer-events-none">
            <span className="bg-black/75 text-gray-200 text-[10px] px-3 py-1 rounded-full border border-white/10">
              Mẹo trên iPhone: Nhấn giữ ảnh để lưu vào Thư viện
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <button
            onClick={() => setShowPopup(false)}
            className="px-5 py-3 text-gray-300 hover:text-white font-semibold bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-xs uppercase tracking-wider"
          >
            Chỉnh sửa tiếp
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[#c19d68] to-[#d4b079] hover:from-[#d4b079] hover:to-[#e2c28d] text-[#0a1520] font-bold rounded-xl transition-all shadow-lg shadow-[#c19d68]/25 active:scale-95 uppercase tracking-wider text-xs"
          >
            <Download size={16} />
            <span>Lưu / Tải ảnh</span>
          </button>
        </div>
      </div>
    </div>
  );
}
