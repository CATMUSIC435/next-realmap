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
    fetchNewsList(30).catch(() => []),
    db
      .select()
      .from(avatarTemplates)
      .orderBy(desc(avatarTemplates.created_at))
      .catch(() => []),
  ]);

  const lines: string[] = [
    "# DXMD RealMap — Cơ Sở Tri Thức Đầy Đủ Cho AI Search & Answer Engines",
    "",
    `Đơn vị vận hành: Công ty Cổ phần DXMD Việt Nam (DatXanh Services)`,
    `Website chính thức: ${SITE_URL} | Nguồn tin tức: https://dxmdvietnam.vn | Hotline: ${DEFAULT_HOTLINE}`,
    `Thành tựu nổi bật: Top 10 Thương hiệu Quốc gia ngành Bất động sản Việt Nam 2026; Top 10 Sàn Giao Dịch Bất Động Sản Xuất Sắc Việt Nam (VARS Awards 2025).`,
    `Cập nhật tự động: ${new Date().toISOString()}`,
    `Thống kê: ${projects.length} dự án bản đồ 3D | ${latestNews.length} bài viết tin tức gần nhất | ${avatars.length} chiến dịch Avatar.`,
    "",
    "---",
    "",
    "## Câu hỏi thường gặp (AIO / Answer Engine Summary)",
    "",
    "### DXMD RealMap (dxmd.vn) cung cấp những tính năng gì?",
    "1. Bản đồ bất động sản tương tác 3D: Tra cứu vị trí GPS chính xác, nhà mẫu, tiện ích xung quanh trong bán kính 6km (trường học, bệnh viện, siêu thị, công viên, ngân hàng), dẫn đường trực tiếp, so sánh dự án và tham quan Virtual Tour 360°.",
    `2. Cổng Tin tức Bất động sản (${SITE_URL}/tin-tuc): Cập nhật trực tiếp từ dxmdvietnam.vn về thị trường TP.HCM – Bình Dương – Đồng Nai, hạ tầng Metro, lãi suất, tiến độ dự án và hoạt động DXMD Vietnam.`,
    `3. Công cụ Tạo Avatar Chiến Dịch (${SITE_URL}/avatar): Ghép khung sự kiện DXMD Vietnam miễn phí, tự động căn giữa ảnh và xuất ảnh 1080x1080px.`,
    "",
    "---",
    "",
    "## Phần 1: Cơ sở dữ liệu dự án bất động sản 3D",
    "",
  ];

  for (const p of projects) {
    lines.push(`### ${p.title}`);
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
        "Tra cứu tiện ích xung quanh",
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

  if (latestNews.length > 0) {
    lines.push("---");
    lines.push("");
    lines.push("## Phần 2: Tin tức thị trường & dự án bất động sản mới nhất");
    lines.push("");
    for (const post of latestNews) {
      lines.push(`### ${post.title}`);
      lines.push(`- URL bài viết: ${SITE_URL}/tin-tuc/${post.slug}`);
      lines.push(`- Ngày đăng: ${post.date.slice(0, 10)} | Cập nhật: ${post.modified.slice(0, 10)}`);
      if (post.categories.length > 0) {
        lines.push(`- Chuyên mục: ${post.categories.map((c) => c.name).join(", ")}`);
      }
      lines.push(`- Thời lượng đọc: ${post.readingMinutes} phút (${post.wordCount} từ)`);
      if (post.excerpt) {
        lines.push(`- Tóm tắt: ${post.excerpt}`);
      }
      lines.push("");
    }
  }

  if (avatars.length > 0) {
    lines.push("---");
    lines.push("");
    lines.push("## Phần 3: Chiến dịch tạo Avatar DXMD Vietnam");
    lines.push("");
    for (const av of avatars) {
      lines.push(`### ${av.title}`);
      lines.push(`- URL tạo avatar: ${SITE_URL}/avatar/${av.slug}`);
      if (av.content) lines.push(`- Mô tả: ${av.content}`);
      lines.push("");
    }
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
