import { NextResponse } from "next/server";
import { wpFetchBuffer } from "@dxmd/wp-client/wp-fetch";
import { TtlLruCache, parseAllowedMediaUrl } from "@/lib/api-utils";

interface CachedFrame {
  bytes: Uint8Array;
  contentType: string;
}

const frameCache = new TtlLruCache<CachedFrame>(32, 60 * 60 * 1000);

/**
 * Same-origin CDN-cached proxy for avatar campaign frames so `<canvas>` draws
 * without CORS tainting and `/avatar/[slug]` SSR never blocks on WordPress downloads.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = parseAllowedMediaUrl(searchParams.get("url"), {
    extraHosts: ["res.cloudinary.com"],
  });
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }

  try {
    const frame = await frameCache.getOrCompute(parsed.httpsUrl, async () => {
      const { buffer, contentType } = await wpFetchBuffer(parsed.httpsUrl, 12_000);
      return {
        bytes: new Uint8Array(buffer),
        contentType: contentType || "image/webp",
      };
    });

    return new NextResponse(new Uint8Array(frame.bytes), {
      status: 200,
      headers: {
        "Content-Type": frame.contentType,
        "Cache-Control":
          "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=31536000",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Avatar frame proxy error:", err);
    return NextResponse.json({ error: "Không thể tải khung ảnh" }, { status: 502 });
  }
}
