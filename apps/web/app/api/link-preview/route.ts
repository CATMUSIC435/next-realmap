import { NextResponse } from "next/server";
import dns from "node:dns/promises";
import { decodeHtmlEntities } from "@dxmd/shared/utils";
import { TtlLruCache } from "@/lib/api-utils";

interface LinkPreviewResult {
  title: string;
  image: string;
  description: string;
}

const linkPreviewCache = new TtlLruCache<LinkPreviewResult>(128, 30 * 60 * 1000);

const MAX_HTML_BYTES = 200_000; // 200 KB is plenty for <head> OG/meta tags
const MAX_URL_LENGTH = 2048;
const FETCH_TIMEOUT_MS = 5_000;

function isPrivateIp(ip: string): boolean {
  const clean = ip.toLowerCase().replace(/^\[|\]$/g, "");
  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
  const mappedV4 = clean.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  const target = mappedV4 ? mappedV4[1] : clean;

  const ipv4Match = target.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (
    target === "::1" ||
    target === "::" ||
    target.startsWith("fc") ||
    target.startsWith("fd") ||
    target.startsWith("fe80:") ||
    target.startsWith("ff")
  ) {
    return true;
  }

  return false;
}

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }
  return isPrivateIp(host);
}

async function resolveAndValidatePublicUrl(rawUrl: string): Promise<URL | null> {
  if (!rawUrl || rawUrl.length > MAX_URL_LENGTH) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (isPrivateOrBlockedHost(parsed.hostname)) {
      return null;
    }
    // Resolve DNS to block DNS-rebinding / nip.io style SSRF to internal IPs
    const records = await dns.lookup(parsed.hostname, { all: true });
    if (!records || records.length === 0) return null;
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

async function readPartialText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    return (await response.text()).slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let result = "";
  let totalBytes = 0;

  try {
    while (totalBytes < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      totalBytes += value.byteLength;
      result += decoder.decode(value, { stream: true });
      if (result.includes("</head>")) break;
    }
    result += decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
  return result;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");

  if (!rawUrl) {
    return NextResponse.json({ error: "Vui lòng cung cấp URL" }, { status: 400 });
  }

  const safeUrl = await resolveAndValidatePublicUrl(rawUrl);
  if (!safeUrl) {
    return NextResponse.json({ error: "URL không hợp lệ hoặc không được phép" }, { status: 400 });
  }

  const cacheKey = safeUrl.toString();

  try {
    const preview = await linkPreviewCache.getOrCompute(cacheKey, async () => {
      const res = await fetch(cacheKey, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        next: { revalidate: 3600 },
      });

      // Ensure redirect target also resolves strictly to a public HTTP(S) IP
      if (res.url && !(await resolveAndValidatePublicUrl(res.url))) {
        throw new Error("DISALLOWED_REDIRECT");
      }

      if (!res.ok) {
        throw new Error(`UPSTREAM_HTTP_${res.status}`);
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
        return { title: "", image: "", description: "" };
      }

      const html = await readPartialText(res, MAX_HTML_BYTES);

      const getMetaProperty = (htmlContent: string, property: string) => {
        const match =
          htmlContent.match(
            new RegExp(
              `<meta(?:\\s+[a-zA-Z0-9-:]+="[^"]*")*\\s+(?:property|name)=["']${property}["'](?:\\s+[a-zA-Z0-9-:]+="[^"]*")*\\s+content=["']([^"']+)["']`,
              "i"
            )
          ) ||
          htmlContent.match(
            new RegExp(
              `<meta(?:\\s+[a-zA-Z0-9-:]+="[^"]*")*\\s+content=["']([^"']+)["'](?:\\s+[a-zA-Z0-9-:]+="[^"]*")*\\s+(?:property|name)=["']${property}["']`,
              "i"
            )
          );
        return match ? decodeHtmlEntities(match[1]) : null;
      };

      let title = getMetaProperty(html, "og:title") || getMetaProperty(html, "twitter:title");
      if (!title) {
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        title = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : "";
      }

      let image = getMetaProperty(html, "og:image") || getMetaProperty(html, "twitter:image") || "";
      if (image && image.startsWith("/")) {
        image = `${safeUrl.protocol}//${safeUrl.host}${image}`;
      }

      const description =
        getMetaProperty(html, "og:description") || getMetaProperty(html, "description") || "";

      return { title, image, description };
    });

    return NextResponse.json(preview, {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DISALLOWED_REDIRECT") {
      return NextResponse.json({ error: "Đích chuyển hướng không được phép" }, { status: 400 });
    }
    if (error instanceof Error && error.message.startsWith("UPSTREAM_HTTP_")) {
      return NextResponse.json({ error: "Không thể truy xuất URL" }, { status: 502 });
    }
    console.error("Lỗi khi lấy link preview:", error);
    return NextResponse.json({ error: "Lỗi khi trích xuất dữ liệu" }, { status: 500 });
  }
}
