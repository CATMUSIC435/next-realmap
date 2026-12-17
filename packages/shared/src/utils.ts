import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Coords, ProjectAcf } from "./types/project";

export const DEFAULT_PROJECT_IMAGE = "/images/default-project.svg";
export const HCM_FALLBACK_COORDS: Coords = { lat: 10.7769, lng: 106.7009 };
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://dxmd.vn";
export const DEFAULT_HOTLINE = "0965.355.355";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9 -]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function normalizeSearchText(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function decodeHtmlEntities(text?: string | null): string {
  if (!text) return "";
  return text
    .replace(/&#8211;/g, "-")
    .replace(/&#8212;/g, "—")
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

export function stripHtml(html?: string | null): string {
  if (!html) return "";
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function isCoordinateString(text?: string | null): boolean {
  if (!text) return false;
  return /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(text.trim());
}

export function parseCoords(coordStr?: string | null): Coords | null {
  if (!coordStr || typeof coordStr !== "string") return null;
  const parts = coordStr.split(",");
  if (parts.length < 2) return null;
  const lat = parseFloat(parts[0].trim());
  const lng = parseFloat(parts[1].trim());
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export function formatLocationLabel(
  location?: string | null,
  fallback = "Đang cập nhật vị trí"
): string {
  if (!location) return fallback;
  // Reject raw HTML embeds like <iframe src="https://www.google.com/maps/embed...">
  if (/<iframe|<script|<div/i.test(location)) return fallback;
  const cleaned = stripHtml(location);
  if (!cleaned || isCoordinateString(cleaned)) return fallback;
  return cleaned;
}

/**
 * Resolves the cleanest human-readable street/area address from WordPress ACF:
 * 1. `tq_list` item titled "Vị trí" / "Địa chỉ" (24/34 projects)
 * 2. Clean `gt_location` (ignoring raw <iframe> strings)
 * 3. Location phrase extracted from `tq_content` / `vt_content`
 */
export function resolveProjectLocation(acf?: ProjectAcf | null, coords?: Coords | null): string {
  if (acf) {
    if (Array.isArray(acf.tq_list)) {
      const locItem = acf.tq_list.find(
        (item) =>
          item?.title &&
          /vị trí|vi tri|địa chỉ|dia chi|khu vực|khu vuc/i.test(item.title) &&
          item.desc &&
          item.desc.trim().length > 2
      );
      if (locItem?.desc) {
        const cleaned = formatLocationLabel(locItem.desc, "");
        if (cleaned) return cleaned;
      }
    }

    const cleanGtLoc = formatLocationLabel(acf.gt_location, "");
    if (cleanGtLoc && cleanGtLoc.length <= 140) return cleanGtLoc;

    const overviewText = stripHtml(acf.tq_content || acf.gt_desc || acf.vt_content);
    if (overviewText) {
      const match = overviewText.match(
        /(?:tọa lạc tại|toạ lạc tại|nằm tại|vị trí tại|mặt tiền)\s+([^.;]{8,110})/i
      );
      if (match?.[1]) {
        return match[1].replace(/\s+do\s+.*$/i, "").trim();
      }
    }
  }

  // Geographic fallback from coordinates around Southern Vietnam
  if (coords) {
    if (coords.lat >= 10.88 && coords.lat <= 11.45 && coords.lng >= 106.5 && coords.lng <= 106.95) {
      return "Bình Dương";
    }
    if (coords.lat >= 10.65 && coords.lat <= 10.95 && coords.lng >= 106.55 && coords.lng <= 106.88) {
      return "TP. Hồ Chí Minh";
    }
    if (coords.lng > 106.85 && coords.lat >= 10.5 && coords.lat <= 11.2) {
      return "Đồng Nai";
    }
  }

  return "Khu vực TP.HCM & vùng phụ cận";
}

export function extractTqSpec(acf: ProjectAcf | undefined, pattern: RegExp): string | undefined {
  if (!acf?.tq_list || !Array.isArray(acf.tq_list)) return undefined;
  const found = acf.tq_list.find((item) => item?.title && pattern.test(item.title) && item.desc);
  return found?.desc ? stripHtml(found.desc) : undefined;
}

export function extractRegion(location?: string | null, coords?: Coords | null): string {
  const normalized = normalizeSearchText(location || "");
  if (
    normalized.includes("binh duong") ||
    normalized.includes("thuan an") ||
    normalized.includes("di an") ||
    normalized.includes("thu dau mot") ||
    normalized.includes("tan uyen") ||
    normalized.includes("ben cat") ||
    normalized.includes("lai thieu") ||
    normalized.includes("vinh phu")
  ) {
    return "Bình Dương";
  }
  if (
    normalized.includes("dong nai") ||
    normalized.includes("bien hoa") ||
    normalized.includes("long thanh") ||
    normalized.includes("nhon trach")
  ) {
    return "Đồng Nai";
  }
  if (
    normalized.includes("long an") ||
    normalized.includes("ben luc") ||
    normalized.includes("duc hoa") ||
    normalized.includes("can giuoc")
  ) {
    return "Long An";
  }
  if (
    normalized.includes("ba ria") ||
    normalized.includes("vung tau") ||
    normalized.includes("phu my")
  ) {
    return "Bà Rịa - Vũng Tàu";
  }
  if (
    normalized.includes("tp hcm") ||
    normalized.includes("tphcm") ||
    normalized.includes("ho chi minh") ||
    normalized.includes("thu duc") ||
    normalized.includes("sai gon") ||
    normalized.includes("saigon") ||
    /\bquan \d+/.test(normalized) ||
    normalized.includes("binh thanh") ||
    normalized.includes("tan binh") ||
    normalized.includes("nha be") ||
    normalized.includes("binh chanh") ||
    normalized.includes("hiep binh")
  ) {
    return "TP.HCM";
  }

  // Fallback by coordinates if text didn't mention province
  if (coords) {
    if (coords.lat >= 10.90 && coords.lng >= 106.5 && coords.lng <= 106.95) return "Bình Dương";
    if (coords.lng > 106.88 && coords.lat >= 10.5 && coords.lat <= 11.2) return "Đồng Nai";
    if (coords.lat >= 10.55 && coords.lat < 10.90 && coords.lng >= 106.45 && coords.lng <= 106.88) {
      return "TP.HCM";
    }
  }

  return "Khu vực khác";
}

/**
 * Calculates great-circle distance in kilometers between two coordinates (Haversine formula).
 */
export function haversineDistanceKm(a: Coords, b: Coords): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function getOptimizedThumbUrl(src: string, width = 128, quality = 72): string {
  if (!src) return DEFAULT_PROJECT_IMAGE;
  const cleaned = src.trim().replace(/["'()\\\r\n]/g, "");
  if (!cleaned) return DEFAULT_PROJECT_IMAGE;
  if (cleaned.startsWith("/")) return cleaned;
  if (
    cleaned.startsWith("https://dxmdvietnam.vn") ||
    cleaned.startsWith("http://dxmdvietnam.vn")
  ) {
    return `/api/thumb?url=${encodeURIComponent(cleaned)}&w=${width}&q=${quality}`;
  }
  return cleaned.startsWith("https://") || cleaned.startsWith("http://")
    ? cleaned
    : DEFAULT_PROJECT_IMAGE;
}

export function getMapPreviewUrl(params: {
  lat: number;
  lng: number;
  zoom?: number;
  w?: number;
  h?: number;
  pin?: boolean;
}): string {
  const sp = new URLSearchParams({
    lat: params.lat.toFixed(5),
    lng: params.lng.toFixed(5),
    zoom: String(params.zoom ?? 11.5),
    w: String(params.w ?? 800),
    h: String(params.h ?? 600),
  });
  if (params.pin) sp.set("pin", "1");
  return `/api/map-preview?${sp.toString()}`;
}

export function formatDuration(seconds?: number | null): string | null {
  if (!seconds || seconds <= 0) return null;
  const totalMins = Math.max(1, Math.round(seconds / 60));
  if (totalMins < 60) return `${totalMins} phút`;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hours} giờ ${mins} phút` : `${hours} giờ`;
}

export function normalizeUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return undefined;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `https://${trimmed}`;
}

export function sanitizePhoneHref(phone?: string | null): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/[^\d+]/g, "");
  return digits.length >= 8 ? `tel:${digits}` : undefined;
}

export function sanitizeHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(
      /<(script|style|iframe|object|embed|form|meta|link|base|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,
      ""
    )
    .replace(/<(script|style|iframe|object|embed|form|meta|link|base)\b[^>]*\/?>/gi, "")
    .replace(/\s(?:on[a-z]+|srcdoc)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*'|[^\s>]*(?:javascript|vbscript|data):[^\s>]*)/gi,
      '$1="#"'
    );
}

/**
 * Extracts a safe, readable message from an unknown thrown value.
 */
export function getErrorMessage(error: unknown, fallback = "Đã xảy ra lỗi"): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  return fallback;
}

/**
 * Checks whether an error was caused by an aborted/cancelled fetch request.
 */
export function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? String((error as { name?: unknown }).name) : "";
  return name === "AbortError";
}

/**
 * Formats a Date or ISO date string using Vietnamese locale conventions.
 */
export function formatDateVi(
  value?: string | Date | null,
  options?: { withTime?: boolean; fallback?: string }
): string {
  const fallback = options?.fallback ?? "";
  if (!value) return fallback;
  try {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return fallback;
    if (options?.withTime) {
      return new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(date);
    }
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  } catch {
    return fallback;
  }
}
