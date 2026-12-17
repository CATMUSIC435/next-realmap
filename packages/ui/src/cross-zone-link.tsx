import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

const EXTERNAL_ZONES = (process.env.NEXT_PUBLIC_EXTERNAL_ZONES || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function isExternalZoneHref(href: string): boolean {
  if (!href || EXTERNAL_ZONES.length === 0) return false;
  if (/^(https?:|mailto:|tel:|#)/i.test(href)) return false;
  return EXTERNAL_ZONES.some(
    (prefix) => href === prefix || href.startsWith(`${prefix}/`)
  );
}

export interface CrossZoneLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">,
    Omit<LinkProps, "href"> {
  href: string;
  children: ReactNode;
}

/**
 * Zone-aware navigation link.
 * - Uses Next.js `<Link>` (soft SPA navigation) inside the Modular Monolith or same zone.
 * - Automatically falls back to `<a href>` (hard navigation) when `NEXT_PUBLIC_EXTERNAL_ZONES`
 *   marks the destination prefix as an independent Multi-Zones deployment, avoiding stale
 *   RSC prefetch 404s across zones.
 */
export function CrossZoneLink({
  href,
  children,
  prefetch,
  replace,
  scroll,
  shallow,
  passHref,
  locale,
  ...rest
}: CrossZoneLinkProps) {
  if (isExternalZoneHref(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link
      href={href}
      prefetch={prefetch}
      replace={replace}
      scroll={scroll}
      shallow={shallow}
      passHref={passHref}
      locale={locale}
      {...rest}
    >
      {children}
    </Link>
  );
}
