import { cn } from "@dxmd/shared/utils";

export interface DxmdLogoProps {
  /** "horizontal": full lockup; "mark": triangle icon only; "responsive": mark on mobile, horizontal on sm+ */
  variant?: "horizontal" | "mark" | "responsive";
  /** Use transparent white-text logo variant directly on dark backgrounds (no white pill/box) */
  onDark?: boolean;
  className?: string;
  imgClassName?: string;
  alt?: string;
}

export function DxmdLogo({
  variant = "horizontal",
  onDark = false,
  className,
  imgClassName,
  alt = "DXMD Vietnam — DatXanh Services",
}: DxmdLogoProps) {
  const horizontalSrc = onDark ? "/logo-horizol-white.png" : "/logo-horizol.png";

  if (variant === "mark") {
    return (
      <span className={cn("inline-flex items-center justify-center shrink-0 w-8 h-8", className)}>
        <img
          src="/dxmd-mark.png"
          alt={alt}
          width={28}
          height={28}
          className={cn("w-full h-full object-contain", imgClassName)}
        />
      </span>
    );
  }

  if (variant === "responsive") {
    return (
      <span className={cn("inline-flex items-center shrink-0", className)}>
        <img
          src="/dxmd-mark.png"
          alt={alt}
          width={26}
          height={26}
          className="sm:hidden h-6.5 w-6.5 object-contain"
        />
        <img
          src={horizontalSrc}
          alt={alt}
          width={150}
          height={28}
          className={cn("hidden sm:block h-6.5 w-auto object-contain", imgClassName)}
        />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center shrink-0", className)}>
      <img
        src={horizontalSrc}
        alt={alt}
        width={171}
        height={32}
        className={cn("h-7 w-auto object-contain", imgClassName)}
      />
    </span>
  );
}
