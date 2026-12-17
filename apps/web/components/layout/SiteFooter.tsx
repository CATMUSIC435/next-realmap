import { CrossZoneLink } from "@dxmd/ui/cross-zone-link";

export default function SiteFooter({ maxWidthClass = "max-w-[1440px]" }: { maxWidthClass?: string }) {
  return (
    <footer className="mt-14 bg-[#0a1520] text-slate-400 border-t border-white/10">
      <div
        className={`${maxWidthClass} mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs`}
      >
        <div className="flex items-center gap-2.5">
          <img
            src="/dxmd-mark.png"
            alt="DXMD"
            width={20}
            height={20}
            className="w-5 h-5 object-contain"
          />
          <span className="font-semibold text-slate-200">
            © 2026 CÔNG TY CỔ PHẦN DXMD VIỆT NAM
          </span>
        </div>
        <nav aria-label="Điều hướng chân trang" className="flex items-center gap-5">
          <CrossZoneLink href="/" className="hover:text-[#e2c28d] transition-colors">
            Bản đồ 3D
          </CrossZoneLink>
          <CrossZoneLink href="/tin-tuc" className="hover:text-[#e2c28d] transition-colors">
            Tin tức
          </CrossZoneLink>
          <CrossZoneLink href="/avatar" className="hover:text-[#e2c28d] transition-colors">
            Avatar
          </CrossZoneLink>
          <CrossZoneLink href="/invitations" className="hover:text-[#e2c28d] transition-colors">
            Thư mời
          </CrossZoneLink>
        </nav>
      </div>
    </footer>
  );
}
