import { unstable_cache } from "next/cache";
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
} from "@dxmd/shared/utils";
import { wpFetchJson } from "./wpFetch";
import type { ProjectAcf, ProjectDetail, ProjectEvent, ProjectListItem } from "@dxmd/shared/types/project";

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

function safeTrimString(val: unknown): string | undefined {
  return typeof val === "string" && val.trim() ? val.trim() : undefined;
}

const fetchProjectListCached = unstable_cache(
  async (): Promise<ProjectListItem[]> => {
    const data = await wpFetchJson<RawWpProject[]>(
      `${WP_API_BASE}?per_page=100&_fields=id,slug,title,excerpt,acf`,
      FETCH_TIMEOUT_MS
    );

    if (!Array.isArray(data)) return [];

    return data.map((raw) => {
      const acf = raw.acf || {};
      const coords = parseCoords(acf["vị_tri"]) ?? deterministicFallbackCoords(raw.id);
      const title = getTitleText(raw);
      const image =
        safeTrimString(acf.banner_img) ||
        safeTrimString(acf.logo) ||
        safeTrimString(acf.hinh_anh_du_an) ||
        DEFAULT_PROJECT_IMAGE;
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
        bannerImg: safeTrimString(acf.banner_img),
        logoWhite: safeTrimString(acf.logo_white),
        lat: coords.lat,
        lng: coords.lng,
        location,
        region,
        developer,
        bank,
        phone: safeTrimString(acf.gt_phone),
        website: normalizeUrl(acf.link_page || acf.gt_web),
        slogan: safeTrimString(acf.gt_slogan),
        has360: Boolean(safeTrimString(acf.tv_360)),
        hasModelHouse: Boolean(acf["vị_tri_nha_mẫu"] && parseCoords(acf["vị_tri_nha_mẫu"])),
        hasVideo: hasAnyVideo(acf),
        tqTitle: safeTrimString(acf.tq_title),
        tqTitleSub: safeTrimString(acf.tq_title_sub),
        gtDesc: safeTrimString(acf.gt_desc),
        summaryText: summaryText || undefined,
        excerptHtml: raw.excerpt?.rendered ? sanitizeHtml(raw.excerpt.rendered) : undefined,
        tqList: Array.isArray(acf.tq_list) ? acf.tq_list : undefined,
      };
    });
  },
  ["wp-project-list"],
  { revalidate: 300 }
);

export async function fetchProjectList(): Promise<ProjectListItem[]> {
  return fetchProjectListCached();
}

const fetchProjectBySlugCached = unstable_cache(
  async (slug: string): Promise<ProjectDetail | null> => {
    const data = await wpFetchJson<RawWpProject[]>(
      `${WP_API_BASE}?slug=${encodeURIComponent(slug)}&_fields=id,slug,title,modified,date,excerpt,content,acf,events`,
      FETCH_TIMEOUT_MS
    );

    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }

    const raw = data[0];
    const acf: ProjectAcf = { ...(raw.acf || {}) };

    if (typeof acf.tq_content === "string") acf.tq_content = sanitizeHtml(acf.tq_content);
    if (typeof acf.tq_over_content === "string") acf.tq_over_content = sanitizeHtml(acf.tq_over_content);
    if (typeof acf.vt_content === "string") acf.vt_content = sanitizeHtml(acf.vt_content);
    if (typeof acf.ti_desc === "string") acf.ti_desc = sanitizeHtml(acf.ti_desc);
    if (typeof acf.mb_content === "string") acf.mb_content = sanitizeHtml(acf.mb_content);
    if (typeof acf.sp_desc === "string") acf.sp_desc = sanitizeHtml(acf.sp_desc);
    if (typeof acf.lh_content === "string") acf.lh_content = sanitizeHtml(acf.lh_content);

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
      phone: safeTrimString(acf.gt_phone),
      website: normalizeUrl(acf.link_page || acf.gt_web),
      slogan: safeTrimString(acf.gt_slogan),
      tour360Url: normalizeUrl(acf.tv_360),
      summaryText: summaryText || undefined,
      excerptHtml: raw.excerpt?.rendered ? sanitizeHtml(raw.excerpt.rendered) : undefined,
      contentHtml: raw.content?.rendered ? sanitizeHtml(raw.content.rendered) : undefined,
      acf,
      events,
    };
  },
  ["wp-project-by-slug"],
  { revalidate: 120 }
);

export async function fetchProjectBySlug(slug: string): Promise<ProjectDetail | null> {
  return fetchProjectBySlugCached(slug);
}

export async function fetchSitemapEntries(): Promise<
  Array<{ slug: string; lastModified: string; eventSlugs: string[] }>
> {
  const data = await wpFetchJson<RawWpProject[]>(
    `${WP_API_BASE}?per_page=100&_fields=slug,modified,date,acf,events`,
    FETCH_TIMEOUT_MS
  );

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
