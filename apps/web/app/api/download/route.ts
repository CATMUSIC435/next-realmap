import { NextRequest, NextResponse } from "next/server";

const ALLOWED_DOWNLOAD_HOSTS = new Set([
  "dxmdvietnam.vn",
  "www.dxmdvietnam.vn",
  "marketing.dxmdvietnam.vn",
  "res.cloudinary.com",
  "dxmd.vn",
]);

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  const rawName = request.nextUrl.searchParams.get("name") || "image.jpg";

  if (!rawUrl || rawUrl.length > 2048) {
    return new NextResponse("Missing or invalid URL", { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return new NextResponse("Invalid URL", { status: 400 });
  }

  if (
    (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
    !ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname.toLowerCase())
  ) {
    return new NextResponse("Disallowed download host", { status: 403 });
  }

  // Strip path/header injection characters from filename
  const safeFilename =
    rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "image.jpg";

  try {
    const response = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": response.headers.get("Content-Type") || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
