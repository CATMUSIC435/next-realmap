"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application route error:", error);
  }, [error]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-b from-rose-50/60 to-white px-4 text-center">
      <div className="w-20 h-20 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-inner mb-6">
        <AlertTriangle className="w-10 h-10" />
      </div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
        Không thể tải dữ liệu bản đồ
      </h1>
      <p className="text-gray-500 max-w-md mt-3 text-sm sm:text-base leading-relaxed">
        Kết nối đến máy chủ dữ liệu đang tạm gián đoạn. Vui lòng thử tải lại sau giây lát.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
        <Button
          onClick={reset}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 h-11 shadow-lg shadow-blue-500/20 flex items-center gap-2 font-semibold"
        >
          <RotateCcw className="w-4 h-4" />
          Thử lại
        </Button>
        <Link href="/">
          <Button
            variant="outline"
            className="rounded-xl px-6 h-11 border-gray-200 flex items-center gap-2 font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Về bản đồ chính
          </Button>
        </Link>
      </div>
    </div>
  );
}
