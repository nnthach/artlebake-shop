import { getAvailableDates } from "@/lib/fastapi/available-dates";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const productIds = searchParams
      .getAll("product_ids")
      .filter(
        (value, index, values) => value && values.indexOf(value) === index,
      );

    if (productIds.length === 0) {
      return NextResponse.json(
        { error: "product_ids is required" },
        { status: 400 },
      );
    }

    try {
      const data = await getAvailableDates(productIds);
      return NextResponse.json({ data });
    } catch {
      console.warn("FastAPI available dates request failed");
      return NextResponse.json(
        { error: "Failed to fetch preorder dates" },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Unexpected error fetching preorder dates:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
