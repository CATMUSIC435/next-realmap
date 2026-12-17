import { NextResponse } from "next/server";
import { fetchNewsPage } from "@dxmd/wp-client/news";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const perPage = parseInt(searchParams.get("per_page") || "15", 10);
  const catParam = searchParams.get("category_id");
  const categoryId = catParam ? parseInt(catParam, 10) : undefined;
  const search = searchParams.get("q") || undefined;

  const result = await fetchNewsPage({
    page: Number.isNaN(page) ? 1 : page,
    perPage: Number.isNaN(perPage) ? 15 : perPage,
    categoryId: categoryId && !Number.isNaN(categoryId) ? categoryId : undefined,
    search,
  });

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
