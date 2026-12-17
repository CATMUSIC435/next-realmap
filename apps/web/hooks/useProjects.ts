"use client";
import { useState, useEffect, useCallback } from "react";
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
import type { ProjectListItem } from "@dxmd/shared/types/project";

export const useProjects = (initialProjects?: ProjectListItem[]) => {
  const hasInitial = Boolean(initialProjects && initialProjects.length > 0);
  const [projects, setProjects] = useState<ProjectListItem[]>(initialProjects || []);
  const [isLoading, setIsLoading] = useState(!hasInitial);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(
        "https://dxmdvietnam.vn/wp-json/wp/v2/du-an?per_page=100&_fields=id,slug,title,excerpt,acf"
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();

      const formattedProjects: ProjectListItem[] = (Array.isArray(data) ? data : []).map(
        (d: any) => {
          const acf = d.acf || {};
          const coords = parseCoords(acf["vị_tri"]) ?? {
            lat: HCM_FALLBACK_COORDS.lat,
            lng: HCM_FALLBACK_COORDS.lng,
          };

          const title = decodeHtmlEntities(d.title?.rendered || "").trim() || "Dự án";
          const image =
            acf.banner_img || acf.logo || acf.hinh_anh_du_an || DEFAULT_PROJECT_IMAGE;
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
            summaryText: stripHtml(acf.gt_desc || acf.tq_content || d.excerpt?.rendered).slice(
              0,
              260
            ),
            excerptHtml: d.excerpt?.rendered ? sanitizeHtml(d.excerpt.rendered) : undefined,
            tqList: Array.isArray(acf.tq_list) ? acf.tq_list : undefined,
          };
        }
      );

      setProjects(formattedProjects);
    } catch (err) {
      console.error("Failed to fetch projects:", err);
      setError("Không thể tải danh sách dự án. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasInitial) {
      fetchProjects();
    }
  }, [hasInitial, fetchProjects]);

  return { projects, isLoading, error, retry: fetchProjects };
};
