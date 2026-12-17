"use client";

import type { ImgHTMLAttributes } from "react";

export interface FallbackImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "onError"> {
  /** Ordered list of backup image URLs to try sequentially if `src` fails to load. */
  fallbackSrcs?: Array<string | null | undefined>;
}

/**
 * Resilient `<img>` that cascades cleanly through `fallbackSrcs` on load error
 * without triggering infinite retry loops or React re-renders.
 */
export function FallbackImage({ src, fallbackSrcs = [], alt = "", ...rest }: FallbackImageProps) {
  return (
    <img
      {...rest}
      src={src}
      alt={alt}
      onError={(e) => {
        const img = e.currentTarget;
        const candidates = fallbackSrcs.filter((u): u is string => Boolean(u));
        const currentIdx = Number.parseInt(img.dataset.fallbackIdx ?? "-1", 10);
        const nextIdx = currentIdx + 1;
        for (let i = nextIdx; i < candidates.length; i += 1) {
          const nextUrl = candidates[i];
          if (nextUrl !== img.src && nextUrl !== img.getAttribute("src")) {
            img.dataset.fallbackIdx = String(i);
            img.src = nextUrl;
            return;
          }
        }
        img.dataset.fallbackIdx = String(candidates.length);
      }}
    />
  );
}
