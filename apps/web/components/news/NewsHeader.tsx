import { Map, Newspaper, Sparkles, Ticket, PhoneCall } from "lucide-react";
import { DEFAULT_HOTLINE } from "@dxmd/shared/utils";
import { CrossZoneLink } from "@dxmd/ui/cross-zone-link";
import { DxmdLogo } from "@dxmd/ui/dxmd-logo";

export default function NewsHeader() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-2">
        <CrossZoneLink
          href="/"
          className="inline-flex items-center group shrink-0"
          title="Về Bản đồ dự án DXMD RealMap"
        >
          <DxmdLogo
            variant="horizontal"
            imgClassName="h-7 sm:h-8 group-hover:opacity-90 transition-opacity"
          />
        </CrossZoneLink>

        <nav
          aria-label="Điều hướng chính"
          className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shrink-0"
        >
          <CrossZoneLink
            href="/"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Map className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Bản đồ</span>
          </CrossZoneLink>
          <CrossZoneLink
            href="/tin-tuc"
            aria-current="page"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-blue-600 text-white shadow-xs whitespace-nowrap"
          >
            <Newspaper className="w-3.5 h-3.5 shrink-0" />
            <span>Tin tức</span>
          </CrossZoneLink>
          <CrossZoneLink
            href="/avatar"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Avatar</span>
          </CrossZoneLink>
          <CrossZoneLink
            href="/invitations"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Ticket className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>Thư mời</span>
          </CrossZoneLink>
        </nav>

        <a
          href={`tel:${DEFAULT_HOTLINE.replace(/\s+/g, "")}`}
          className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shrink-0 shadow-xs"
        >
          <PhoneCall className="w-3.5 h-3.5" />
          <span>{DEFAULT_HOTLINE}</span>
        </a>
      </div>
    </header>
  );
}
