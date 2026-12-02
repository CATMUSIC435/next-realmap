import { NextResponse } from "next/server";
import { haversineDistanceKm } from "@/lib/utils";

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
  { label: string; mapboxQuery: string; osmFilter: string }
> = {
  school: {
    label: "Trường học",
    mapboxQuery: "trường học",
    osmFilter: '["amenity"~"school|university|college|kindergarten"]',
  },
  hospital: {
    label: "Y tế / Bệnh viện",
    mapboxQuery: "bệnh viện phòng khám",
    osmFilter: '["amenity"~"hospital|clinic|pharmacy"]',
  },
  mall: {
    label: "Siêu thị / TTTM",
    mapboxQuery: "siêu thị trung tâm thương mại",
    osmFilter: '["shop"~"supermarket|mall|department_store|convenience"]',
  },
  park: {
    label: "Công viên",
    mapboxQuery: "công viên",
    osmFilter: '["leisure"~"park|garden|playground"]',
  },
  bank: {
    label: "Ngân hàng",
    mapboxQuery: "ngân hàng",
    osmFilter: '["amenity"~"bank|atm"]',
  },
  cafe: {
    label: "Cafe / Ẩm thực",
    mapboxQuery: "cafe nhà hàng",
    osmFilter: '["amenity"~"cafe|restaurant"]',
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

function classifyOsmElement(tags: Record<string, string>): AmenityCategoryId | null {
  const amenity = tags.amenity || "";
  const shop = tags.shop || "";
  const leisure = tags.leisure || "";

  if (/school|university|college|kindergarten/.test(amenity)) return "school";
  if (/hospital|clinic|pharmacy/.test(amenity)) return "hospital";
  if (/supermarket|mall|department_store|convenience/.test(shop)) return "mall";
  if (/park|garden|playground/.test(leisure)) return "park";
  if (/bank|atm/.test(amenity)) return "bank";
  if (/cafe|restaurant/.test(amenity)) return "cafe";
  return null;
}

async function fetchFromOverpass(
  lat: number,
  lng: number,
  radiusMeters: number,
  category?: AmenityCategoryId
): Promise<NearbyAmenityItem[]> {
  const filters = category
    ? [CATEGORY_META[category].osmFilter]
    : Object.values(CATEGORY_META).map((c) => c.osmFilter);

  const unionParts = filters
    .map(
      (f) =>
        `node${f}(around:${radiusMeters},${lat},${lng});way${f}(around:${radiusMeters},${lat},${lng});`
    )
    .join("");

  const query = `[out:json][timeout:3];(${unionParts});out center tags 120;`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "DXMD-RealMap/1.0",
    },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(2500),
    next: { revalidate: 86400 },
  });

  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
  const json = await res.json();
  const elements = Array.isArray(json.elements) ? json.elements : [];

  const seen = new Set<string>();
  const items: NearbyAmenityItem[] = [];

  for (const el of elements) {
    const tags: Record<string, string> = el.tags || {};
    const name = (tags["name:vi"] || tags.name || "").trim();
    if (!name || name.length < 2) continue;

    const pLat = typeof el.lat === "number" ? el.lat : el.center?.lat;
    const pLng = typeof el.lon === "number" ? el.lon : el.center?.lon;
    if (typeof pLat !== "number" || typeof pLng !== "number") continue;

    const cat = category || classifyOsmElement(tags);
    if (!cat) continue;

    const dedupeKey = `${cat}:${name.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const distanceKm = haversineDistanceKm({ lat, lng }, { lat: pLat, lng: pLng });
    const { driveMinutes, walkMinutes } = estimateTimes(distanceKm);
    const street = [tags["addr:housenumber"], tags["addr:street"], tags["addr:suburb"]]
      .filter(Boolean)
      .join(" ");

    items.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      category: cat,
      categoryLabel: CATEGORY_META[cat].label,
      address: street || undefined,
      lat: pLat,
      lng: pLng,
      distanceKm: Number(distanceKm.toFixed(2)),
      driveMinutes,
      walkMinutes,
    });
  }

  return items.sort((a, b) => a.distanceKm - b.distanceKm);
}

async function fetchFromMapboxFallback(
  lat: number,
  lng: number,
  radiusMeters: number,
  category?: AmenityCategoryId
): Promise<NearbyAmenityItem[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return [];

  const catsToQuery: AmenityCategoryId[] = category
    ? [category]
    : ["school", "hospital", "mall", "park", "bank", "cafe"];

  const delta = Math.max(0.015, radiusMeters / 111000);
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  const radiusKm = radiusMeters / 1000;

  const responses = await Promise.allSettled(
    catsToQuery.map(async (cat) => {
      const q = CATEGORY_META[cat].mapboxQuery;
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json?access_token=${token}&proximity=${lng},${lat}&bbox=${bbox}&country=VN&limit=6&language=vi`,
        { signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } }
      );
      if (!res.ok) return [];
      const json = await res.json();
      const features = Array.isArray(json.features) ? json.features : [];

      return features
        .filter((f: any) => Array.isArray(f.center) && f.center.length >= 2)
        .map((f: any) => {
          const [pLng, pLat] = f.center;
          const distanceKm = haversineDistanceKm({ lat, lng }, { lat: pLat, lng: pLng });
          const { driveMinutes, walkMinutes } = estimateTimes(distanceKm);
          return {
            id: `mb-${cat}-${f.id}`,
            name: f.text || f.place_name,
            category: cat,
            categoryLabel: CATEGORY_META[cat].label,
            address: f.place_name || undefined,
            lat: pLat,
            lng: pLng,
            distanceKm: Number(distanceKm.toFixed(2)),
            driveMinutes,
            walkMinutes,
          } as NearbyAmenityItem;
        })
        .filter((item: NearbyAmenityItem) => item.distanceKm <= radiusKm * 1.4);
    })
  );

  const merged: NearbyAmenityItem[] = [];
  const seen = new Set<string>();
  for (const r of responses) {
    if (r.status === "fulfilled") {
      for (const item of r.value) {
        const key = `${item.category}:${item.name.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }
    }
  }
  return merged.sort((a, b) => a.distanceKm - b.distanceKm);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || "");
  const lng = parseFloat(searchParams.get("lng") || "");
  const radiusParam = parseInt(searchParams.get("radius") || "3000", 10);
  const categoryParam = searchParams.get("category") as AmenityCategoryId | null;

  if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: "Tọa độ không hợp lệ" }, { status: 400 });
  }

  const radius = Math.min(Math.max(Number.isNaN(radiusParam) ? 3000 : radiusParam, 500), 6000);
  const validCategory =
    categoryParam && categoryParam in CATEGORY_META ? categoryParam : undefined;

  let items: NearbyAmenityItem[] = [];
  let source: "osm" | "mapbox" = "osm";

  // Run fast Overpass (2.5s cap) and Mapbox in parallel so response stays fast (~0.5-2.5s)
  const [overpassRes, mapboxRes] = await Promise.allSettled([
    fetchFromOverpass(lat, lng, radius, validCategory),
    fetchFromMapboxFallback(lat, lng, radius, validCategory),
  ]);

  const osmItems = overpassRes.status === "fulfilled" ? overpassRes.value : [];
  const mbItems = mapboxRes.status === "fulfilled" ? mapboxRes.value : [];

  if (osmItems.length > 0) {
    items = [...osmItems];
    const seen = new Set(items.map((i) => `${i.category}:${i.name.toLowerCase()}`));
    for (const f of mbItems) {
      const k = `${f.category}:${f.name.toLowerCase()}`;
      if (!seen.has(k)) {
        seen.add(k);
        items.push(f);
      }
    }
    items.sort((a, b) => a.distanceKm - b.distanceKm);
  } else {
    items = mbItems;
    source = "mapbox";
  }

  // Keep a balanced cap per category when querying "all"
  if (!validCategory) {
    const counts = new Map<AmenityCategoryId, number>();
    items = items.filter((item) => {
      const c = counts.get(item.category) || 0;
      if (c >= 6) return false;
      counts.set(item.category, c + 1);
      return true;
    });
  } else {
    items = items.slice(0, 12);
  }

  return NextResponse.json(
    { items, source, radius },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
