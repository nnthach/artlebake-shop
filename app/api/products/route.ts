import { getProducts } from "@/lib/fastapi/products";
import { getSearchParams } from "@/utils/logic-get";
import { IngredientItem } from "@/types";
import { NextRequest, NextResponse } from "next/server";

export interface FormattedProduct {
  id: string;
  price: number | null;
  image_url: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string | null;

  category: {
    id: string;
    name: string | { vi: string; en: string };
  } | null;

  name: string | null;
  description: string | null;
  slug: string | null;

  ingredients: Pick<IngredientItem, "id" | "name">[];
}

export async function GET(req: NextRequest) {
  try {
    // 1. GET PARAMETERS
    const {
      category_id,
      sort_by,
      order,
      locale,
      page,
      limit,
      is_bestseller,
      search,
    } = getSearchParams(req);

    const validSortBy = sort_by === "name" ? "name" : "created_at";
    const normalizedOrder = order === "asc" ? "asc" : "desc";
    const normalizedLocale = locale.trim().toLowerCase() === "en" ? "en" : "vi";

    // 2. Parse page/limit & pagination
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 10));

    // FastAPI serves only active storefront data
    try {
      const products = await getProducts({
        page: pageNum,
        limit: limitNum,
        locale: normalizedLocale,
        sort_by: validSortBy,
        order: normalizedOrder,
        ...(is_bestseller !== null && is_bestseller !== ""
          ? { is_bestseller: is_bestseller === "true" }
          : {}),
        ...(category_id ? { category_id } : {}),
        ...(search ? { search } : {}),
      });
      const formatted: FormattedProduct[] = products.data.map((product) => ({
        id: product.id,
        price: product.price,
        image_url: product.image_url,
        is_active: product.is_active,
        created_at: product.created_at,
        updated_at: product.updated_at,
        category: product.category,
        name: product.name,
        description: product.description,
        slug: product.slug,
        ingredients: product.ingredients,
      }));

      return NextResponse.json(
        { success: true, data: formatted, pagination: products.pagination },
        { status: 200 },
      );
    } catch {
      console.warn("FastAPI product list request failed");
      return NextResponse.json(
        { success: false, error: "Failed to fetch products" },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Fetch products error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
