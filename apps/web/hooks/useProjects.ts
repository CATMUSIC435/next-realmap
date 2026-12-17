"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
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
  stripHtml,
} from "@dxmd/shared/utils";
import type { ProjectAcf, ProjectListItem } from "@dxmd/shared/types/project";
import { fetchJson } from "@/lib/http";
import { queryKeys } from "./useApiQueries";

interface WpProjectDto {
  id: number;
  slug: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  acf?: ProjectAcf;
}

const WP_PROJECTS_URL =
  "https://dxmdvietnam.vn/wp-json/wp/v2/du-an?per_page=100&_fields=id,slug,title,excerpt,acf";

function mapWpProject(d: WpProjectDto): ProjectListItem {
  const acf = d.acf || {};
  const coords = parseCoords(acf["vị_tri"]) ?? {
    lat: HCM_FALLBACK_COORDS.lat,
    lng: HCM_FALLBACK_COORDS.lng,
  };

  const title = decodeHtmlEntities(d.title?.rendered || "").trim() || "Dự án";
  const image = acf.banner_img || acf.logo || acf.hinh_anh_du_an || DEFAULT_PROJECT_IMAGE;
  const location = resolveProjectLocation(acf, coords);
  const region = extractRegion(
    `${location} ${stripHtml(acf.tq_content)} ${stripHtml(acf.gt_location)}`,
    coords
  );

  return {
    id: d.id,
    slug: d.slug,
    title,
    image,
    bannerImg: acf.banner_img || undefined,
    logoWhite: acf.logo_white || undefined,
    lat: coords.lat,
    lng: coords.lng,
    location,
    region,
    developer: extractTqSpec(acf, /chủ đầu tư|chu dau tu|phát triển/i),
    bank: extractTqSpec(acf, /ngân hàng|ngan hang/i),
    phone: acf.gt_phone?.trim() || undefined,
    website: normalizeUrl(acf.link_page || acf.gt_web),
    slogan: acf.gt_slogan?.trim() || undefined,
    has360: Boolean(acf.tv_360 && String(acf.tv_360).trim()),
    hasModelHouse: Boolean(acf["vị_tri_nha_mẫu"] && parseCoords(acf["vị_tri_nha_mẫu"])),
    hasVideo: Boolean(
      (Array.isArray(acf.tv_video) && acf.tv_video.length > 0) ||
        acf.video_youtube ||
        acf.video_tiktok
    ),
    tqTitle: acf.tq_title || undefined,
    tqTitleSub: acf.tq_title_sub || undefined,
    gtDesc: acf.gt_desc || undefined,
    summaryText: stripHtml(acf.gt_desc || acf.tq_content || d.excerpt?.rendered).slice(0, 260),
    excerptHtml: d.excerpt?.rendered ? sanitizeHtml(d.excerpt.rendered) : undefined,
    tqList: Array.isArray(acf.tq_list) ? acf.tq_list : undefined,
  };
}

export const useProjects = (initialProjects?: ProjectListItem[]) => {
  const hasInitial = Boolean(initialProjects && initialProjects.length > 0);

  const query = useQuery({
    queryKey: queryKeys.projects,
    enabled: !hasInitial,
    initialData: hasInitial ? initialProjects : undefined,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    queryFn: async ({ signal }) => {
      const data = await fetchJson<unknown>(WP_PROJECTS_URL, { signal, timeoutMs: 12_000 });
      return Array.isArray(data) ? (data as WpProjectDto[]).map(mapWpProject) : [];
    },
  });

  const retry = useCallback(() => {
    void query.refetch();
  }, [query]);

  return {
    projects: query.data ?? [],
    isLoading: query.isLoading,
    error: query.isError ? "Không thể tải danh sách dự án. Vui lòng thử lại." : null,
    retry,
  };
};
