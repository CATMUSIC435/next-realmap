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
          className="inline-flex items-center group shrink-0"
          title="Quay lại Bản đồ dự án DXMD"
        >
          {/* Compact triangle mark on tiny mobile (<430px) so all nav pills fit with 0 overflow; full horizontal logo on sm+ */}
          <span className="sm:hidden w-8 h-8 rounded-lg bg-white border border-white/20 flex items-center justify-center p-1 shadow-sm">
            <img
              src="/dxmd-mark.png"
              alt="DXMD Vietnam"
              width={24}
              height={24}
              className="w-full h-full object-contain"
            />
          </span>
          <span className="hidden sm:inline-flex items-center bg-white/95 rounded-xl px-2.5 py-1.5 shadow-sm group-hover:bg-white transition-colors">
            <img
              src="/logo-horizol.png"
              alt="DXMD Vietnam — DatXanh Services"
              width={150}
              height={28}
              className="h-6 w-auto object-contain"
            />
          </span>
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
