import { NextResponse } from "next/server";
import { wpFetchBuffer } from "@dxmd/wp-client/wp-fetch";

const ALLOWED_HOSTS = new Set([
  "dxmdvietnam.vn",
  "www.dxmdvietnam.vn",
  "marketing.dxmdvietnam.vn",
  "res.cloudinary.com",
]);

/**
 * Same-origin CDN-cached proxy for avatar campaign frames so `<canvas>` draws
 * without CORS tainting and `/avatar/[slug]` SSR never blocks on WordPress downloads
 * or bloats HTML with 300KB base64 strings.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");

  if (!rawUrl || rawUrl.length > 1024) {
    return NextResponse.json({ error: "URL không hợp lệ" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "URL không hợp lệ" }, { status: 400 });
  }

  if (
    (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
    !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())
  ) {
    return NextResponse.json({ error: "Nguồn ảnh không được phép" }, { status: 403 });
  }

  try {
    const httpsUrl = parsed.toString().replace(/^http:\/\//i, "https://");
    const { buffer, contentType } = await wpFetchBuffer(httpsUrl, 10_000);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType || "image/webp",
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
