import { NextResponse } from "next/server";
import sharp from "sharp";
import { wpFetchBuffer } from "@dxmd/wp-client/wp-fetch";

const ALLOWED_HOSTS = new Set(["dxmdvietnam.vn", "www.dxmdvietnam.vn"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");
  const wParam = parseInt(searchParams.get("w") || "160", 10);
  const qParam = parseInt(searchParams.get("q") || "72", 10);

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

  const width = Math.min(Math.max(Number.isNaN(wParam) ? 160 : wParam, 48), 1200);
  const quality = Math.min(Math.max(Number.isNaN(qParam) ? 72 : qParam, 40), 85);

  try {
    const httpsUrl = parsed.toString().replace(/^http:\/\//i, "https://");
    const { buffer } = await wpFetchBuffer(httpsUrl, 8000);

    const optimized = await sharp(buffer)
      .rotate()
      .resize({ width, withoutEnlargement: true, fit: "inside" })
      .webp({ quality, effort: 4 })
      .toBuffer();

    return new NextResponse(new Uint8Array(optimized), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=31536000",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Thumbnail optimization error:", err);
    return NextResponse.json({ error: "Không thể tối ưu ảnh" }, { status: 502 });
  }
}
