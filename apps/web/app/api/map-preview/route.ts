import { NextResponse } from "next/server";
import sharp from "sharp";
import { TtlLruCache, clampFloat, clampInt, parseCoordinates } from "@/lib/api-utils";

const mapPreviewCache = new TtlLruCache<Uint8Array>(64, 60 * 60 * 1000);

/**
 * Generates a lightweight WebP static Mapbox preview (~25-45 KB instead of 1.6 MB WebGL JS)
 * for instant LCP (<1.2s) before interactive Mapbox GL mounts on user interaction.
 */
export async function GET(request: Request) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "Missing Mapbox token" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const coords = parseCoordinates(searchParams.get("lat"), searchParams.get("lng"), {
    lat: 10.8289,
    lng: 106.7141,
  });
  if (!coords) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  const zoom = clampFloat(searchParams.get("zoom"), 11.5, 5, 18);
  const w = clampInt(searchParams.get("w"), 800, 320, 1280);
  const h = clampInt(searchParams.get("h"), 600, 320, 1000);
  const pin = searchParams.get("pin") === "1";

  const cacheKey = `${coords.lat.toFixed(5)}|${coords.lng.toFixed(5)}|${zoom.toFixed(1)}|${w}x${h}|${pin ? 1 : 0}`;
  const overlay = pin ? `pin-l+2563eb(${coords.lng.toFixed(5)},${coords.lat.toFixed(5)})/` : "";
  const mapboxUrl = `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/${overlay}${coords.lng.toFixed(5)},${coords.lat.toFixed(5)},${zoom.toFixed(1)},0/${w}x${h}?access_token=${encodeURIComponent(token)}&attribution=false&logo=false`;

  try {
    const webp = await mapPreviewCache.getOrCompute(cacheKey, async () => {
      const res = await fetch(mapboxUrl, {
        signal: AbortSignal.timeout(7000),
        next: { revalidate: 86400 },
      });
      if (!res.ok) {
        throw new Error(`Mapbox static preview failed (${res.status})`);
      }
      const rawBuf = Buffer.from(await res.arrayBuffer());
      const out = await sharp(rawBuf).webp({ quality: 75, effort: 4 }).toBuffer();
      return new Uint8Array(out);
    });

    return new NextResponse(new Uint8Array(webp), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Static map preview error:", err);
    return NextResponse.json({ error: "Static map preview error" }, { status: 502 });
  }
}
