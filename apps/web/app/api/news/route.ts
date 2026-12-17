import { NextResponse } from "next/server";
import { fetchNewsPage } from "@dxmd/wp-client/news";
import { clampInt } from "@/lib/api-utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = clampInt(searchParams.get("page"), 1, 1, 500);
  const perPage = clampInt(searchParams.get("per_page"), 15, 1, 50);
  const catParam = searchParams.get("category_id");
  const parsedCat = catParam ? Number.parseInt(catParam, 10) : Number.NaN;
  const categoryId = !Number.isNaN(parsedCat) && parsedCat > 0 ? parsedCat : undefined;
  const search = searchParams.get("q")?.trim().slice(0, 160) || undefined;

  try {
    const result = await fetchNewsPage({
      page,
      perPage,
      categoryId,
      search,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("News API error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách tin tức" },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
