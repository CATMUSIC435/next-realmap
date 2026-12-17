"use client";

import { usePathname } from "next/navigation";
import { Map, Newspaper, PhoneCall, Sparkles, Ticket } from "lucide-react";
import { DEFAULT_HOTLINE, cn } from "@dxmd/shared/utils";
import { CrossZoneLink } from "@dxmd/ui/cross-zone-link";
import { DxmdLogo } from "@dxmd/ui/dxmd-logo";

export interface SiteHeaderProps {
  variant?: "light" | "dark";
  maxWidthClass?: string;
}

const NAV_ITEMS = [
  {
    href: "/",
    label: "Bản đồ",
    icon: Map,
    lightIconClass: "text-blue-600",
    match: (p: string) => p === "/" || p.startsWith("/du-an"),
  },
  {
    href: "/tin-tuc",
    label: "Tin tức",
    icon: Newspaper,
    lightIconClass: "text-emerald-600",
    match: (p: string) => p.startsWith("/tin-tuc"),
  },
  {
    href: "/avatar",
    label: "Avatar",
    icon: Sparkles,
    lightIconClass: "text-amber-600",
    match: (p: string) => p.startsWith("/avatar"),
  },
  {
    href: "/invitations",
    label: "Thư mời",
    icon: Ticket,
    lightIconClass: "text-indigo-600",
    hideOnSmall: true,
    match: (p: string) => p.startsWith("/invitations") || p.startsWith("/share"),
  },
] as const;

export default function SiteHeader({
  variant = "light",
  maxWidthClass = "max-w-[1440px]",
}: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const isDark = variant === "dark";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full backdrop-blur-md border-b",
        isDark
          ? "bg-[#0a1520]/90 border-white/10"
          : "bg-white/95 border-slate-200/80 shadow-xs"
      )}
    >
      <div
        className={cn(
          maxWidthClass,
          "mx-auto px-3 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-2"
        )}
      >
        <CrossZoneLink
          href="/"
          className="inline-flex items-center group shrink-0"
          title="Về Bản đồ dự án DXMD RealMap"
        >
          <DxmdLogo
            variant="responsive"
            onDark={isDark}
            imgClassName="h-7 sm:h-8 group-hover:opacity-90 transition-opacity"
          />
        </CrossZoneLink>

        <nav
          aria-label="Điều hướng chính"
          className={cn(
            "flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl border shrink-0",
            isDark
              ? "bg-white/5 border-white/10"
              : "bg-slate-100/90 border-slate-200/80"
          )}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <CrossZoneLink
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap",
                  "hideOnSmall" in item && item.hideOnSmall ? "hidden md:inline-flex" : "inline-flex",
                  active
                    ? isDark
                      ? "bg-[#c19d68] text-[#0a1520] shadow-xs"
                      : "bg-blue-600 text-white shadow-xs"
                    : isDark
                      ? "text-gray-300 hover:text-white hover:bg-white/10"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white"
                )}
              >
                <Icon
                  className={cn(
                    "w-3.5 h-3.5 shrink-0",
                    active
                      ? isDark
                        ? "text-[#0a1520]"
                        : "text-white"
                      : isDark
                        ? "text-[#c19d68]"
                        : item.lightIconClass
                  )}
                />
                <span>{item.label}</span>
              </CrossZoneLink>
            );
          })}
        </nav>

        <a
          href={`tel:${DEFAULT_HOTLINE.replace(/\s+/g, "")}`}
          className={cn(
            "hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 shadow-xs",
            isDark
              ? "bg-white/10 hover:bg-[#c19d68] text-gray-100 hover:text-[#0a1520] border border-white/15"
              : "bg-slate-900 hover:bg-blue-700 text-white"
          )}
        >
          <PhoneCall className="w-3.5 h-3.5" />
          <span>{DEFAULT_HOTLINE}</span>
        </a>
      </div>
    </header>
  );
}
