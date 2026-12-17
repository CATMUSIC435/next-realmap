import { cn } from "@dxmd/shared/utils";

export interface DxmdLogoProps {
  /** "horizontal": full lockup; "mark": triangle icon only; "responsive": mark on mobile, horizontal on sm+ */
  variant?: "horizontal" | "mark" | "responsive";
  /** Wrap inside a crisp white rounded pill for dark navy headers/sidebars */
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
  const pillClass = onDark
    ? "bg-white/95 rounded-xl px-2.5 py-1.5 shadow-sm"
    : "";

  if (variant === "mark") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center shrink-0",
          onDark && "w-9 h-9 rounded-lg bg-white p-1.5 shadow-sm",
          className
        )}
      >
        <img
          src="/dxmd-mark.png"
          alt={alt}
          width={26}
          height={26}
          className={cn("w-full h-full object-contain", imgClassName)}
        />
      </span>
    );
  }

  if (variant === "responsive") {
    return (
      <span className={cn("inline-flex items-center shrink-0", className)}>
        <span
          className={cn(
            "sm:hidden w-8 h-8 rounded-lg flex items-center justify-center p-1",
            onDark && "bg-white border border-white/20 shadow-sm"
          )}
        >
          <img
            src="/dxmd-mark.png"
            alt={alt}
            width={24}
            height={24}
            className="w-full h-full object-contain"
          />
        </span>
        <span className={cn("hidden sm:inline-flex items-center", pillClass)}>
          <img
            src="/logo-horizol.png"
            alt={alt}
            width={150}
            height={28}
            className={cn("h-6 w-auto object-contain", imgClassName)}
          />
        </span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center shrink-0", pillClass, className)}>
      <img
        src="/logo-horizol.png"
        alt={alt}
        width={171}
        height={32}
        className={cn("h-7 w-auto object-contain", imgClassName)}
      />
    </span>
  );
}
