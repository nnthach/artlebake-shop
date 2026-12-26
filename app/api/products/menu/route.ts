import { getMenu } from "@/lib/fastapi/menu";
import { getSearchParams } from "@/utils/logic-get";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    // 1. GET PARAMETERS
    const { category_id, order, locale, page, limit, search } =
      getSearchParams(req);

    const normalizedOrder = order === "asc" ? "asc" : "desc";
    const normalizedLocale = locale.trim().toLowerCase() === "en" ? "en" : "vi";

    // 2. parse page/limit & pagination
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));

    // FastAPI serves only active storefront data
    try {
      const menu = await getMenu({
        page: pageNum,
        limit: limitNum,
        locale: normalizedLocale,
        order: normalizedOrder,
        ...(category_id ? { category_id } : {}),
        ...(search ? { search } : {}),
      });

      return NextResponse.json(
        { success: true, ...menu },
        { status: 200 },
      );
    } catch {
      console.warn("FastAPI menu request failed");
      return NextResponse.json(
        { success: false, error: "Failed to fetch menu" },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Fetch menu daily inventories error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
