"use client";

import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/http";
import type { AmenityCategoryId, NearbyAmenityItem } from "@/app/api/nearby-amenities/route";
import type { NewsPageResult } from "@dxmd/wp-client/news";

export interface MapboxFeature {
  id: string;
  text: string;
  place_name: string;
  center: [number, number];
}

export interface LinkPreviewData {
  title?: string;
  image?: string;
  description?: string;
  error?: string;
}

interface NearbyAmenitiesResponse {
  items: NearbyAmenityItem[];
  source: string;
  radius: number;
}

interface MapboxGeocodeResponse {
  features?: MapboxFeature[];
}

export const queryKeys = {
  projects: ["projects"] as const,
  nearbyAmenities: (lat: number, lng: number, radius: number, category?: AmenityCategoryId) =>
    ["nearby-amenities", lat.toFixed(4), lng.toFixed(4), radius, category ?? "all"] as const,
  linkPreview: (url: string) => ["link-preview", url] as const,
  geocode: (query: string) => ["mapbox-geocode", query.trim().toLowerCase()] as const,
  newsFeed: (categoryId: number | undefined, query: string) =>
    ["news-feed", categoryId ?? "all", query.trim().toLowerCase()] as const,
};

export function useNearbyAmenities({
  lat,
  lng,
  radius = 3000,
  category,
  enabled = true,
}: {
  lat: number;
  lng: number;
  radius?: number;
  category?: AmenityCategoryId;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: queryKeys.nearbyAmenities(lat, lng, radius, category),
    enabled,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        radius: String(radius),
      });
      if (category) params.set("category", category);
      const res = await fetchJson<NearbyAmenitiesResponse>(
        `/api/nearby-amenities?${params.toString()}`,
        { signal, timeoutMs: 10_000 }
      );
      return Array.isArray(res.items) ? res.items : [];
    },
  });
}

export function useLinkPreview(url: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.linkPreview(url),
    enabled: enabled && Boolean(url),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 0,
    queryFn: async ({ signal }) => {
      const data = await fetchJson<LinkPreviewData>(
        `/api/link-preview?url=${encodeURIComponent(url)}`,
        { signal, timeoutMs: 7_000 }
      );
      if (data?.error) return null;
      return data;
    },
  });
}

export async function fetchMapboxGeocode(
  query: string,
  options?: { limit?: number; autocomplete?: boolean; signal?: AbortSignal }
): Promise<MapboxFeature[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const trimmed = query.trim();
  if (!token || !trimmed) return [];

  const params = new URLSearchParams({
    access_token: token,
    limit: String(options?.limit ?? 5),
    country: "VN",
  });
  if (options?.autocomplete) params.set("autocomplete", "true");

  const data = await fetchJson<MapboxGeocodeResponse>(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(trimmed)}.json?${params.toString()}`,
    { signal: options?.signal, timeoutMs: 8_000 }
  );
  return Array.isArray(data.features) ? data.features : [];
}

export function useMapboxGeocode(query: string, enabled = true) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: queryKeys.geocode(trimmed),
    enabled: enabled && trimmed.length >= 3,
    staleTime: 15 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    queryFn: ({ signal }) =>
      fetchMapboxGeocode(trimmed, { limit: 5, autocomplete: true, signal }),
  });
}

export function useNewsInfiniteFeed({
  categoryId,
  query,
  initialPage,
  isDefaultUnfiltered,
  perPage = 15,
}: {
  categoryId?: number;
  query: string;
  initialPage: NewsPageResult;
  isDefaultUnfiltered: boolean;
  perPage?: number;
}) {
  return useInfiniteQuery({
    queryKey: queryKeys.newsFeed(categoryId, query),
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    initialData: isDefaultUnfiltered
      ? { pages: [initialPage], pageParams: [1] }
      : undefined,
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({
        page: String(pageParam),
        per_page: String(perPage),
      });
      if (categoryId) params.set("category_id", String(categoryId));
      const trimmed = query.trim();
      if (trimmed) params.set("q", trimmed);
      return fetchJson<NewsPageResult>(`/api/news?${params.toString()}`, {
        signal,
        timeoutMs: 12_000,
      });
    },
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
  });
}
