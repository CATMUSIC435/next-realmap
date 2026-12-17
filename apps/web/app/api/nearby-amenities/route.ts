import { NextResponse } from "next/server";
import { haversineDistanceKm } from "@dxmd/shared/utils";
import { TtlLruCache, clampInt, parseCoordinates } from "@/lib/api-utils";

export type AmenityCategoryId =
  | "school"
  | "hospital"
  | "mall"
  | "park"
  | "bank"
  | "cafe";

export interface NearbyAmenityItem {
  id: string;
  name: string;
  category: AmenityCategoryId;
  categoryLabel: string;
  address?: string;
  lat: number;
  lng: number;
  distanceKm: number;
  driveMinutes: number;
  walkMinutes: number;
}

const CATEGORY_META: Record<
  AmenityCategoryId,
  { label: string; searchBoxCategories: string[] }
> = {
  school: {
    label: "Trường học",
    searchBoxCategories: ["school", "university"],
  },
  hospital: {
    label: "Y tế / Bệnh viện",
    searchBoxCategories: ["hospital", "clinic"],
  },
  mall: {
    label: "Siêu thị / TTTM",
    searchBoxCategories: ["supermarket", "shopping_mall"],
  },
  park: {
    label: "Công viên",
    searchBoxCategories: ["park"],
  },
  bank: {
    label: "Ngân hàng",
    searchBoxCategories: ["bank"],
  },
  cafe: {
    label: "Cafe / Ẩm thực",
    searchBoxCategories: ["cafe", "restaurant"],
  },
};

function estimateTimes(distanceKm: number) {
  // Urban road factor ~1.3x straight line; ~25 km/h motorbike/car, ~4.8 km/h walking
  const roadKm = distanceKm * 1.3;
  return {
    driveMinutes: Math.max(1, Math.round((roadKm / 25) * 60)),
    walkMinutes: Math.max(1, Math.round((roadKm / 4.8) * 60)),
  };
}

async function fetchCategoryFromSearchBox(
  cat: AmenityCategoryId,
  lat: number,
  lng: number,
  radiusMeters: number,
  limitPerQuery: number
): Promise<NearbyAmenityItem[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return [];

  const meta = CATEGORY_META[cat];
  const radiusKm = radiusMeters / 1000;
  // Slightly wider bbox so boundary POIs aren't clipped before haversine filtering
  const deltaLat = (radiusMeters * 1.25) / 111_320;
  const deltaLng =
    (radiusMeters * 1.25) / (111_320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const bbox = `${(lng - deltaLng).toFixed(5)},${(lat - deltaLat).toFixed(5)},${(lng + deltaLng).toFixed(5)},${(lat + deltaLat).toFixed(5)}`;

  const calls = meta.searchBoxCategories.map(async (sbCat) => {
    const url =
      `https://api.mapbox.com/search/searchbox/v1/category/${encodeURIComponent(sbCat)}` +
      `?access_token=${encodeURIComponent(token)}` +
      `&proximity=${lng},${lat}` +
      `&bbox=${bbox}` +
      `&limit=${limitPerQuery}` +
      `&language=vi`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    const features = Array.isArray(json.features) ? json.features : [];

    const parsed: NearbyAmenityItem[] = [];
    for (const f of features) {
      const coords = f?.geometry?.coordinates;
      const props = f?.properties || {};
      const name = String(props.name || "").trim();
      if (!name || !Array.isArray(coords) || coords.length < 2) continue;

      const [pLng, pLat] = coords;
      if (typeof pLat !== "number" || typeof pLng !== "number") continue;

      const distanceKm = haversineDistanceKm({ lat, lng }, { lat: pLat, lng: pLng });
      const { driveMinutes, walkMinutes } = estimateTimes(distanceKm);

      parsed.push({
        id: String(props.mapbox_id || `${cat}-${pLat.toFixed(5)}-${pLng.toFixed(5)}`),
        name,
        category: cat,
        categoryLabel: meta.label,
        address: props.address || props.full_address || props.place_formatted || undefined,
        lat: pLat,
        lng: pLng,
        distanceKm: Number(distanceKm.toFixed(2)),
        driveMinutes,
        walkMinutes,
      });
    }
    return parsed;
  });

  const settled = await Promise.allSettled(calls);
  const all: NearbyAmenityItem[] = [];
  const seen = new Set<string>();

  for (const res of settled) {
    if (res.status !== "fulfilled") continue;
    for (const item of res.value) {
      const key = item.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      all.push(item);
    }
  }

  all.sort((a, b) => a.distanceKm - b.distanceKm);

  const withinRadius = all.filter((item) => item.distanceKm <= radiusKm * 1.15);
  return withinRadius.length > 0 ? withinRadius : all.slice(0, 4);
}

const amenitiesServerCache = new TtlLruCache<NearbyAmenityItem[]>(128, 15 * 60 * 1000);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const coords = parseCoordinates(searchParams.get("lat"), searchParams.get("lng"));
  if (!coords) {
    return NextResponse.json({ error: "Tọa độ không hợp lệ" }, { status: 400 });
  }

  const radius = clampInt(searchParams.get("radius"), 3000, 500, 6000);
  const categoryParam = searchParams.get("category") as AmenityCategoryId | null;
  const validCategory =
    categoryParam && categoryParam in CATEGORY_META ? categoryParam : undefined;

  const cacheKey = `${coords.lat.toFixed(4)},${coords.lng.toFixed(4)}|${radius}|${validCategory ?? "all"}`;
  const items = await amenitiesServerCache.getOrCompute(
    cacheKey,
    async () => {
      const categoriesToFetch: AmenityCategoryId[] = validCategory
        ? [validCategory]
        : ["school", "hospital", "mall", "park", "bank", "cafe"];
      const limitPerQuery = validCategory ? 10 : 5;

      const settled = await Promise.allSettled(
        categoriesToFetch.map((cat) =>
          fetchCategoryFromSearchBox(cat, coords.lat, coords.lng, radius, limitPerQuery)
        )
      );

      const collected: NearbyAmenityItem[] = [];
      for (const res of settled) {
        if (res.status === "fulfilled") {
          collected.push(...(validCategory ? res.value.slice(0, 12) : res.value.slice(0, 6)));
        }
      }
      collected.sort((a, b) => a.distanceKm - b.distanceKm);
      return collected;
    },
    (list) => list.length > 0
  );

  return NextResponse.json(
    { items, source: "mapbox-searchbox", radius },
    {
      headers: {
        "Cache-Control":
          items.length > 0
            ? "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800"
            : "no-store",
      },
    }
  );
}
