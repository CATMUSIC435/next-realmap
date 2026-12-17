import { NextRequest, NextResponse } from "next/server";
import { wpFetchBuffer } from "@dxmd/wp-client/wp-fetch";
import { isWordPressHost, parseAllowedMediaUrl } from "@/lib/api-utils";

export async function GET(request: NextRequest) {
  const parsed = parseAllowedMediaUrl(request.nextUrl.searchParams.get("url"), {
    extraHosts: ["res.cloudinary.com", "dxmd.vn"],
    maxLength: 2048,
  });
  if ("error" in parsed) {
    return new NextResponse(parsed.error, { status: parsed.status });
  }

  const rawName = request.nextUrl.searchParams.get("name") || "image.jpg";
  const safeFilename =
    rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "image.jpg";

  try {
    let bytes: Uint8Array;
    let contentType = "application/octet-stream";

    if (isWordPressHost(parsed.url.hostname)) {
      const result = await wpFetchBuffer(parsed.httpsUrl, 12_000);
      bytes = new Uint8Array(result.buffer);
      contentType = result.contentType || contentType;
    } else {
      const response = await fetch(parsed.httpsUrl, {
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
      }
      bytes = new Uint8Array(await response.arrayBuffer());
      contentType = response.headers.get("Content-Type") || contentType;
    }

    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return new NextResponse("Internal Server Error", { status: 502 });
  }
}
