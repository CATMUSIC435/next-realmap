import { NextResponse } from "next/server";
import { fetchProjectList } from "@/lib/projects";
import { DEFAULT_HOTLINE, SITE_URL } from "@/lib/utils";

export const revalidate = 3600;

export async function GET() {
  let projects: Awaited<ReturnType<typeof fetchProjectList>> = [];
  try {
    projects = await fetchProjectList();
  } catch (err) {
    console.error("llms.txt fetch failed:", err);
  }

  const byRegion = new Map<string, typeof projects>();
  for (const p of projects) {
    const arr = byRegion.get(p.region) || [];
    arr.push(p);
    byRegion.set(p.region, arr);
  }

  const lines: string[] = [
    "# DXMD RealMap — Bản Đồ Bất Động Sản Tương Tác 3D (DXMD Vietnam)",
    "",
    "> Nền tảng bản đồ bất động sản tương tác 3D của DXMD Vietnam, cung cấp vị trí tọa độ chính xác, chỉ đường GPS, nhà mẫu, Virtual Tour 360°, video review, mặt bằng và tiện ích xung quanh cho các dự án tại TP.HCM, Bình Dương, Đồng Nai và vùng phụ cận.",
    "",
    `- Website chính: ${SITE_URL}`,
    `- Sitemap XML: ${SITE_URL}/sitemap.xml`,
    `- Tài liệu đầy đủ cho AI: ${SITE_URL}/llms-full.txt`,
    `- Hotline tư vấn: ${DEFAULT_HOTLINE}`,
    `- Tổng số dự án đang niêm yết: ${projects.length}`,
    "",
    "## Danh sách dự án theo khu vực",
    "",
  ];

  for (const [region, list] of byRegion.entries()) {
    lines.push(`### ${region} (${list.length} dự án)`);
    for (const p of list) {
      const extras = [
        p.developer ? `CĐT: ${p.developer}` : null,
        p.has360 ? "Có Tour 360°" : null,
        p.hasModelHouse ? "Có Nhà mẫu" : null,
      ]
        .filter(Boolean)
        .join(" | ");
      lines.push(
        `- [${p.title}](${SITE_URL}/du-an/${p.slug}): ${p.location} (GPS: ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)})${extras ? ` — ${extras}` : ""}`
      );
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
