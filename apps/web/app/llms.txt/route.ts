import { NextResponse } from "next/server";
import { fetchProjectList } from "@dxmd/wp-client/projects";
import { fetchNewsList } from "@dxmd/wp-client/news";
import { db } from "@dxmd/db/drizzle";
import { avatarTemplates } from "@dxmd/db/schema";
import { desc } from "drizzle-orm";
import { DEFAULT_HOTLINE, SITE_URL } from "@dxmd/shared/utils";

export const revalidate = 3600;

export async function GET() {
  const [projects, latestNews, avatars] = await Promise.all([
    fetchProjectList().catch(() => []),
    fetchNewsList(20).catch(() => []),
    db
      .select({ slug: avatarTemplates.slug, title: avatarTemplates.title })
      .from(avatarTemplates)
      .orderBy(desc(avatarTemplates.created_at))
      .catch(() => []),
  ]);

  const byRegion = new Map<string, typeof projects>();
  for (const p of projects) {
    const arr = byRegion.get(p.region) || [];
    arr.push(p);
    byRegion.set(p.region, arr);
  }

  const lines: string[] = [
    "# DXMD RealMap — Nền Tảng Bản Đồ Bất Động Sản 3D & Tin Tức (DXMD Vietnam)",
    "",
    "> Hệ sinh thái số chính thức của Công ty Cổ phần DXMD Việt Nam (DatXanh Services — Top 10 Thương hiệu Quốc gia ngành BĐS 2026 & Top 10 Sàn Giao Dịch BĐS Xuất Sắc VARS Awards 2025). Cung cấp bản đồ dự án bất động sản tương tác 3D (GPS, chỉ đường, nhà mẫu, tiện ích xung quanh, Virtual Tour 360°), bản tin thị trường bất động sản cập nhật từ dxmdvietnam.vn và công cụ tạo Avatar / Thư mời sự kiện.",
    "",
    "## Các phân hệ chính",
    `- [Bản đồ dự án 3D tương tác](${SITE_URL}/): ${projects.length} dự án tại TP.HCM, Bình Dương, Đồng Nai & vùng phụ cận`,
    `- [Tin tức thị trường & dự án BĐS](${SITE_URL}/tin-tuc): Tin thị trường, hạ tầng Metro, tiến độ dự án và tin DXMD Vietnam`,
    `- [Tạo Avatar Chiến Dịch](${SITE_URL}/avatar): ${avatars.length} khung avatar chính thức của DXMD Vietnam`,
    `- [Tạo Thư Mời Sự Kiện](${SITE_URL}/invitations): Công cụ tạo thiệp mời cá nhân hóa`,
    `- [Tài liệu tri thức đầy đủ cho AI](${SITE_URL}/llms-full.txt)`,
    `- [Sitemap XML](${SITE_URL}/sitemap.xml)`,
    `- Hotline tư vấn: ${DEFAULT_HOTLINE}`,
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

  if (latestNews.length > 0) {
    lines.push("## Tin tức bất động sản mới nhất");
    lines.push("");
    for (const post of latestNews) {
      const cat = post.categories[0]?.name ? `[${post.categories[0].name}] ` : "";
      const dateStr = post.date ? post.date.slice(0, 10) : "";
      lines.push(
        `- [${post.title}](${SITE_URL}/tin-tuc/${post.slug}) (${dateStr}): ${cat}${post.excerpt.slice(0, 180)}`
      );
    }
    lines.push("");
  }

  if (avatars.length > 0) {
    lines.push("## Chiến dịch Avatar DXMD Vietnam");
    lines.push("");
    for (const av of avatars) {
      lines.push(`- [${av.title}](${SITE_URL}/avatar/${av.slug})`);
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
