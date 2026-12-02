"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Map, Newspaper, Sparkles, Ticket } from "lucide-react";

export default function InvitationNav() {
  const pathname = usePathname();
  const isAvatar = pathname?.startsWith("/avatar");
  const isInvitations = pathname?.startsWith("/invitations") || pathname?.startsWith("/share");

  return (
    <nav
      aria-label="Điều hướng nền tảng DXMD"
      className="sticky top-0 z-40 w-full bg-[#0a1520]/90 backdrop-blur-md border-b border-white/10"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 group shrink-0"
          title="Quay lại Bản đồ dự án DXMD"
        >
          <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center p-1 group-hover:border-[#c19d68]/60 transition-colors">
            <img
              src="/dxmd-mark.png"
              alt="DXMD Vietnam"
              width={24}
              height={24}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-xs sm:text-sm font-bold text-white tracking-wider group-hover:text-[#e2c28d] transition-colors">
              <span className="sm:hidden">DXMD</span>
              <span className="hidden sm:inline">DXMD VIETNAM</span>
            </span>
            <span className="text-[10px] text-gray-400 hidden sm:block mt-0.5">
              Bản đồ & Chiến dịch
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-0.5 sm:gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 whitespace-nowrap transition-colors"
          >
            <Map className="w-3.5 h-3.5 text-[#c19d68] shrink-0" />
            <span>Bản đồ</span>
          </Link>
          <Link
            href="/tin-tuc"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 whitespace-nowrap transition-colors"
          >
            <Newspaper className="w-3.5 h-3.5 text-[#c19d68] shrink-0" />
            <span>Tin tức</span>
          </Link>
          <Link
            href="/avatar"
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
              isAvatar
                ? "bg-[#c19d68] text-[#0a1520] shadow-sm"
                : "text-gray-300 hover:text-white hover:bg-white/10"
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isAvatar ? "text-[#0a1520]" : "text-[#c19d68]"}`} />
            <span className="sm:hidden">Avatar</span>
            <span className="hidden sm:inline">Tạo Avatar</span>
          </Link>
          <Link
            href="/invitations"
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              isInvitations
                ? "bg-[#c19d68] text-[#0a1520] shadow-sm"
                : "text-gray-300 hover:text-white hover:bg-white/10"
            }`}
          >
            <Ticket className={`w-3.5 h-3.5 shrink-0 ${isInvitations ? "text-[#0a1520]" : "text-[#c19d68]"}`} />
            <span>Thư mời</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
