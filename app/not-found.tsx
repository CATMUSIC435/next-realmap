import Link from "next/link";
import { MapPinOff, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-b from-blue-50/70 to-white px-4 text-center">
      <div className="w-20 h-20 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-inner mb-6">
        <MapPinOff className="w-10 h-10" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
        Không tìm thấy dự án
      </h1>
      <p className="text-gray-500 max-w-md mt-3 text-sm sm:text-base leading-relaxed">
        Đường dẫn bạn truy cập không tồn tại hoặc dự án đã được cập nhật sang địa chỉ mới.
      </p>
      <Link href="/" className="mt-8">
        <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 h-11 shadow-lg shadow-blue-500/20 flex items-center gap-2 font-semibold">
          <ArrowLeft className="w-4 h-4" />
          Quay về bản đồ dự án
        </Button>
      </Link>
    </div>
  );
}
