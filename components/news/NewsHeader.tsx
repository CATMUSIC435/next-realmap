import Link from "next/link";
import { Map, Newspaper, Sparkles, Ticket, PhoneCall } from "lucide-react";
import { DEFAULT_HOTLINE } from "@/lib/utils";

export default function NewsHeader() {
  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 group shrink-0"
          title="Về Bản đồ dự án DXMD RealMap"
        >
          <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center p-1.5 shadow-sm group-hover:scale-105 transition-transform">
            <img
              src="/dxmd-mark.png"
              alt="DXMD Vietnam"
              width={24}
              height={24}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight group-hover:text-blue-700 transition-colors">
              <span className="sm:hidden">DXMD</span>
              <span className="hidden sm:inline">DXMD VIETNAM</span>
            </span>
            <span className="text-[10px] text-slate-500 hidden sm:block mt-0.5 font-medium">
              Tin tức & Bản đồ BĐS 3D
            </span>
          </div>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shrink-0"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Map className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Bản đồ</span>
          </Link>
          <Link
            href="/tin-tuc"
            aria-current="page"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-blue-600 text-white shadow-xs whitespace-nowrap"
          >
            <Newspaper className="w-3.5 h-3.5 shrink-0" />
            <span>Tin tức</span>
          </Link>
          <Link
            href="/avatar"
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Avatar</span>
          </Link>
          <Link
            href="/invitations"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
          >
            <Ticket className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>Thư mời</span>
          </Link>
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
