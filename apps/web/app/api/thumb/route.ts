import { NextResponse } from "next/server";
import sharp from "sharp";
import { wpFetchBuffer } from "@dxmd/wp-client/wp-fetch";
import { TtlLruCache, clampInt, parseAllowedMediaUrl } from "@/lib/api-utils";

const MAX_CONCURRENT_UPSTREAM = 4;
const thumbCache = new TtlLruCache<Uint8Array>(160, 30 * 60 * 1000);

let activeUpstream = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (activeUpstream < MAX_CONCURRENT_UPSTREAM) {
    activeUpstream += 1;
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    waitQueue.push(() => {
      activeUpstream += 1;
      resolve();
    });
  });
}

function releaseSlot() {
  activeUpstream = Math.max(0, activeUpstream - 1);
  const next = waitQueue.shift();
  if (next) next();
}

function buildWebpResponse(bytes: Uint8Array) {
  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control":
        "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=31536000",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = parseAllowedMediaUrl(searchParams.get("url"));
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  const width = clampInt(searchParams.get("w"), 160, 48, 1200);
  const quality = clampInt(searchParams.get("q"), 72, 40, 85);
  const cacheKey = `${parsed.httpsUrl}|${width}|${quality}`;

  try {
    const bytes = await thumbCache.getOrCompute(cacheKey, async () => {
      await acquireSlot();
      try {
        const { buffer } = await wpFetchBuffer(parsed.httpsUrl, 14_000);
        const optimized = await sharp(buffer)
          .rotate()
          .resize({ width, withoutEnlargement: true, fit: "inside" })
          .webp({ quality, effort: 4 })
          .toBuffer();
        return new Uint8Array(optimized);
      } finally {
        releaseSlot();
      }
    });
    return buildWebpResponse(bytes);
  } catch (err) {
    console.error("Thumbnail optimization error, redirecting to origin:", err);
    return NextResponse.redirect(parsed.httpsUrl, 307);
  }
}
