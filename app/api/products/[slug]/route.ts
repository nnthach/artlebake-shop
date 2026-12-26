import { getProductBySlug } from "@/lib/fastapi/menu";
import { FastApiHttpError } from "@/lib/fastapi/http-client";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const locale = req.nextUrl.searchParams.get("locale") ?? "vi";

    if (!slug) {
      return NextResponse.json(
        { success: false, error: "Slug is required" },
        { status: 400 },
      );
    }

    try {
      const product = await getProductBySlug(
        slug,
        locale.trim().toLowerCase() === "en" ? "en" : "vi",
      );
      const formatted = {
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
        daily: {
          planned_quantity: product.daily.planned_quantity,
          remaining_quantity: product.daily.remaining_quantity,
          available: product.daily.available,
        },
        preorder: product.preorder,
      };

      return NextResponse.json(
        { success: true, data: formatted },
        { status: 200 },
      );
    } catch (error) {
      if (error instanceof FastApiHttpError && error.status === 404) {
        return NextResponse.json(
          { success: false, error: "Product not found" },
          { status: 404 },
        );
      }

      console.warn("FastAPI product detail request failed");
      return NextResponse.json(
        { success: false, error: "Failed to fetch product" },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Get product by slug error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
