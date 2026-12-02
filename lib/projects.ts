import {
  DEFAULT_PROJECT_IMAGE,
  HCM_FALLBACK_COORDS,
  decodeHtmlEntities,
  extractRegion,
  extractTqSpec,
  normalizeUrl,
  parseCoords,
  resolveProjectLocation,
  sanitizeHtml,
  slugify,
  stripHtml,
} from "@/lib/utils";
import type { ProjectAcf, ProjectDetail, ProjectEvent, ProjectListItem } from "@/types/project";

const WP_API_BASE = "https://dxmdvietnam.vn/wp-json/wp/v2/du-an";
const FETCH_TIMEOUT_MS = 10_000;

interface RawWpProject {
  id: number;
  slug: string;
  modified?: string;
  date?: string;
  title?: { rendered?: string } | string;
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  acf?: ProjectAcf;
  events?: ProjectEvent[];
}

function getTitleText(raw: RawWpProject): string {
  const value = typeof raw.title === "string" ? raw.title : raw.title?.rendered || "";
  return decodeHtmlEntities(value).trim() || "Dự án";
}

function deterministicFallbackCoords(id: number): { lat: number; lng: number } {
  const hashA = ((id * 9301 + 49297) % 233280) / 233280 - 0.5;
  const hashB = ((id * 2333 + 12345) % 233280) / 233280 - 0.5;
  return {
    lat: HCM_FALLBACK_COORDS.lat + hashA * 0.08,
    lng: HCM_FALLBACK_COORDS.lng + hashB * 0.08,
  };
}

function hasAnyVideo(acf: ProjectAcf): boolean {
  if (Array.isArray(acf.tv_video) && acf.tv_video.length > 0) return true;
  if (typeof acf.tv_video === "string" && acf.tv_video.trim()) return true;
  if (Array.isArray(acf.video_youtube) && acf.video_youtube.length > 0) return true;
  if (typeof acf.video_youtube === "string" && acf.video_youtube.trim()) return true;
  if (Array.isArray(acf.video_tiktok) && acf.video_tiktok.length > 0) return true;
  if (typeof acf.video_tiktok === "string" && acf.video_tiktok.trim()) return true;
  return false;
}

export async function fetchProjectList(): Promise<ProjectListItem[]> {
  const res = await fetch(
    `${WP_API_BASE}?per_page=100&_fields=id,slug,title,excerpt,acf`,
    {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }
  );

  if (!res.ok) {
    throw new Error(`WordPress API returned HTTP ${res.status} while listing projects`);
  }

  const data: RawWpProject[] = await res.json();
  if (!Array.isArray(data)) return [];

  return data.map((raw) => {
    const acf = raw.acf || {};
    const coords = parseCoords(acf["vị_tri"]) ?? deterministicFallbackCoords(raw.id);
    const title = getTitleText(raw);
    const image = acf.banner_img || acf.logo || acf.hinh_anh_du_an || DEFAULT_PROJECT_IMAGE;
    const location = resolveProjectLocation(acf, coords);
    const region = extractRegion(
      `${location} ${stripHtml(acf.tq_content)} ${stripHtml(acf.gt_location)}`,
      coords
    );
    const developer = extractTqSpec(acf, /chủ đầu tư|chu dau tu|phát triển/i);
    const bank = extractTqSpec(acf, /ngân hàng|ngan hang/i);
    const summaryText = stripHtml(acf.gt_desc || acf.tq_content || raw.excerpt?.rendered).slice(
      0,
      260
    );

    return {
      id: raw.id,
      slug: raw.slug,
      title,
      image,
      bannerImg: acf.banner_img || undefined,
      logoWhite: acf.logo_white || undefined,
      lat: coords.lat,
      lng: coords.lng,
      location,
      region,
      developer,
      bank,
      phone: acf.gt_phone?.trim() || undefined,
      website: normalizeUrl(acf.link_page || acf.gt_web),
      slogan: acf.gt_slogan?.trim() || undefined,
      has360: Boolean(acf.tv_360 && String(acf.tv_360).trim()),
      hasModelHouse: Boolean(acf["vị_tri_nha_mẫu"] && parseCoords(acf["vị_tri_nha_mẫu"])),
      hasVideo: hasAnyVideo(acf),
      tqTitle: acf.tq_title || undefined,
      tqTitleSub: acf.tq_title_sub || undefined,
      gtDesc: acf.gt_desc || undefined,
      summaryText: summaryText || undefined,
      excerptHtml: raw.excerpt?.rendered ? sanitizeHtml(raw.excerpt.rendered) : undefined,
      tqList: Array.isArray(acf.tq_list) ? acf.tq_list : undefined,
    };
  });
}

export async function fetchProjectBySlug(slug: string): Promise<ProjectDetail | null> {
  const res = await fetch(
    `${WP_API_BASE}?slug=${encodeURIComponent(slug)}&_fields=id,slug,title,modified,date,excerpt,content,acf,events`,
    {
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }
  );

  if (!res.ok) {
    throw new Error(`WordPress API returned HTTP ${res.status} for slug "${slug}"`);
  }

  const data: RawWpProject[] = await res.json();
  if (!Array.isArray(data) || data.length === 0) {
    return null;
  }

  const raw = data[0];
  const acf: ProjectAcf = { ...(raw.acf || {}) };

  // Sanitize WordPress HTML blocks once on the server
  if (acf.tq_content) acf.tq_content = sanitizeHtml(acf.tq_content);
  if (acf.tq_over_content) acf.tq_over_content = sanitizeHtml(acf.tq_over_content);
  if (acf.vt_content) acf.vt_content = sanitizeHtml(acf.vt_content);
  if (acf.ti_desc) acf.ti_desc = sanitizeHtml(acf.ti_desc);
  if (acf.mb_content) acf.mb_content = sanitizeHtml(acf.mb_content);
  if (acf.sp_desc) acf.sp_desc = sanitizeHtml(acf.sp_desc);
  if (acf.lh_content) acf.lh_content = sanitizeHtml(acf.lh_content);

  const coords = parseCoords(acf["vị_tri"]) ?? HCM_FALLBACK_COORDS;
  const location = resolveProjectLocation(acf, coords);
  const region = extractRegion(`${location} ${stripHtml(acf.tq_content)}`, coords);
  const developer = extractTqSpec(acf, /chủ đầu tư|chu dau tu|phát triển/i);
  const summaryText = stripHtml(
    acf.gt_desc || acf.tq_content || raw.excerpt?.rendered || acf.vt_content
  ).slice(0, 320);

  const events = Array.isArray(acf.events)
    ? acf.events
    : Array.isArray(raw.events)
      ? raw.events
      : [];

  return {
    id: raw.id,
    slug: raw.slug,
    title: getTitleText(raw),
    modified: raw.modified || raw.date,
    location,
    region,
    developer,
    phone: acf.gt_phone?.trim() || undefined,
    website: normalizeUrl(acf.link_page || acf.gt_web),
    slogan: acf.gt_slogan?.trim() || undefined,
    tour360Url: normalizeUrl(acf.tv_360),
    summaryText: summaryText || undefined,
    excerptHtml: raw.excerpt?.rendered ? sanitizeHtml(raw.excerpt.rendered) : undefined,
    contentHtml: raw.content?.rendered ? sanitizeHtml(raw.content.rendered) : undefined,
    acf,
    events,
  };
}

export async function fetchSitemapEntries(): Promise<
  Array<{ slug: string; lastModified: string; eventSlugs: string[] }>
> {
  const res = await fetch(
    `${WP_API_BASE}?per_page=100&_fields=slug,modified,date,acf,events`,
    {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    }
  );

  if (!res.ok) return [];
  const data: RawWpProject[] = await res.json();
  if (!Array.isArray(data)) return [];

  return data.map((project) => {
    const events = project.acf?.events || project.events || [];
    const eventSlugs = Array.isArray(events)
      ? events
          .map((e) => (e?.name_event ? slugify(e.name_event) : ""))
          .filter(Boolean)
      : [];

    return {
      slug: project.slug,
      lastModified: new Date(project.modified || project.date || Date.now()).toISOString(),
      eventSlugs,
    };
  });
}
