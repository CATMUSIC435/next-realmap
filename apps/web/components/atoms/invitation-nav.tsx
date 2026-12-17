"use client";

import { usePathname } from "next/navigation";
import { Map, Newspaper, Sparkles, Ticket } from "lucide-react";
import { CrossZoneLink } from "@dxmd/ui/cross-zone-link";
import { DxmdLogo } from "@dxmd/ui/dxmd-logo";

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
        <CrossZoneLink
          href="/"
          className="inline-flex items-center group shrink-0"
          title="Quay lại Bản đồ dự án DXMD"
        >
          <DxmdLogo variant="responsive" onDark />
        </CrossZoneLink>

        <div className="flex items-center gap-0.5 sm:gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
          <CrossZoneLink
            href="/"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 whitespace-nowrap transition-colors"
          >
            <Map className="w-3.5 h-3.5 text-[#c19d68] shrink-0" />
            <span>Bản đồ</span>
          </CrossZoneLink>
          <CrossZoneLink
            href="/tin-tuc"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 whitespace-nowrap transition-colors"
          >
            <Newspaper className="w-3.5 h-3.5 text-[#c19d68] shrink-0" />
            <span>Tin tức</span>
          </CrossZoneLink>
          <CrossZoneLink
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
          </CrossZoneLink>
          <CrossZoneLink
            href="/invitations"
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              isInvitations
                ? "bg-[#c19d68] text-[#0a1520] shadow-sm"
                : "text-gray-300 hover:text-white hover:bg-white/10"
            }`}
          >
            <Ticket className={`w-3.5 h-3.5 shrink-0 ${isInvitations ? "text-[#0a1520]" : "text-[#c19d68]"}`} />
            <span>Thư mời</span>
          </CrossZoneLink>
        </div>
      </div>
    </nav>
  );
}
