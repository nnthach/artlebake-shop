import { getCategories } from "@/lib/fastapi/categories";
import { getSearchParams } from "@/utils/logic-get";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { sort_by, order, locale } = getSearchParams(req);

    const validSortBy = ["name", "created_at"].includes(sort_by)
      ? sort_by
      : "created_at";
    const normalizedOrder = order === "asc" ? "asc" : "desc";
    const normalizedLocale = locale.trim().toLowerCase() === "en" ? "en" : "vi";

    // FastAPI serves only active storefront data
    try {
      const data = await getCategories(
        validSortBy,
        normalizedOrder,
        normalizedLocale,
      );
      return NextResponse.json({ success: true, data }, { status: 200 });
    } catch {
      console.warn("FastAPI category request failed");
      return NextResponse.json(
        { success: false, error: "Failed to fetch categories" },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Fetch categories error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
