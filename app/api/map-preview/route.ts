import { NextResponse } from "next/server";
import sharp from "sharp";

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
  const lat = parseFloat(searchParams.get("lat") || "10.8289");
  const lng = parseFloat(searchParams.get("lng") || "106.7141");
  const zoom = Math.min(Math.max(parseFloat(searchParams.get("zoom") || "11.5"), 5), 18);
  const w = Math.min(Math.max(parseInt(searchParams.get("w") || "800", 10), 320), 1280);
  const h = Math.min(Math.max(parseInt(searchParams.get("h") || "600", 10), 320), 1000);
  const pin = searchParams.get("pin") === "1";

  if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  const overlay = pin ? `pin-l+2563eb(${lng.toFixed(5)},${lat.toFixed(5)})/` : "";
  const mapboxUrl = `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/${overlay}${lng.toFixed(5)},${lat.toFixed(5)},${zoom.toFixed(1)},0/${w}x${h}?access_token=${encodeURIComponent(token)}&attribution=false&logo=false`;

  try {
    const res = await fetch(mapboxUrl, {
      signal: AbortSignal.timeout(7000),
      next: { revalidate: 86400 },
    });
    if (!res.ok) {
      return NextResponse.json({ error: "Mapbox static preview failed" }, { status: 502 });
    }
    const rawBuf = Buffer.from(await res.arrayBuffer());
    const webp = await sharp(rawBuf).webp({ quality: 75, effort: 4 }).toBuffer();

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
