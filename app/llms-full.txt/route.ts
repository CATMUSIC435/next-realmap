import { NextResponse } from "next/server";
import { fetchProjectList } from "@/lib/projects";
import { DEFAULT_HOTLINE, SITE_URL } from "@/lib/utils";

export const revalidate = 3600;

export async function GET() {
  let projects: Awaited<ReturnType<typeof fetchProjectList>> = [];
  try {
    projects = await fetchProjectList();
  } catch (err) {
    console.error("llms-full.txt fetch failed:", err);
  }

  const lines: string[] = [
    "# DXMD RealMap — Cơ Sở Tri Thức Đầy Đủ Về Các Dự Án Bất Động Sản",
    "",
    `Nguồn chính thức: ${SITE_URL} | Hotline: ${DEFAULT_HOTLINE}`,
    `Cập nhật tự động: ${new Date().toISOString()}`,
    `Tổng số dự án: ${projects.length}`,
    "",
    "---",
    "",
  ];

  for (const p of projects) {
    lines.push(`## ${p.title}`);
    lines.push(`- URL Bản đồ chi tiết: ${SITE_URL}/du-an/${p.slug}`);
    lines.push(`- Khu vực: ${p.region}`);
    lines.push(`- Địa chỉ / Vị trí: ${p.location}`);
    lines.push(`- Tọa độ GPS: ${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`);
    if (p.developer) lines.push(`- Chủ đầu tư / Phát triển: ${p.developer}`);
    if (p.bank) lines.push(`- Ngân hàng hỗ trợ: ${p.bank}`);
    if (p.slogan) lines.push(`- Slogan: ${p.slogan}`);
    lines.push(`- Hotline: ${p.phone || DEFAULT_HOTLINE}`);
    if (p.website) lines.push(`- Website dự án: ${p.website}`);
    lines.push(
      `- Tính năng nổi bật: ${[
        "Bản đồ 3D & Chỉ đường GPS",
        p.has360 ? "Virtual Tour 360°" : null,
        p.hasModelHouse ? "Vị trí Nhà mẫu / Sales Gallery" : null,
        p.hasVideo ? "Video Review YouTube/TikTok" : null,
      ]
        .filter(Boolean)
        .join(", ")}`
    );
    if (p.tqList && p.tqList.length > 0) {
      lines.push("- Thông số tổng quan:");
      for (const spec of p.tqList) {
        if (spec.title && spec.desc) {
          lines.push(`  - ${spec.title}: ${spec.desc}`);
        }
      }
    }
    if (p.summaryText) {
      lines.push(`- Mô tả tóm tắt: ${p.summaryText}`);
    }
    lines.push("");
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
