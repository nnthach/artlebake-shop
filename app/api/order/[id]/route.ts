import {
  getFastApiCheckoutErrorStatus,
  getPaidCheckoutOrder,
} from "@/lib/fastapi/checkout";
import { FastApiHttpError } from "@/lib/fastapi/http-client";
import { NextRequest, NextResponse } from "next/server";

// get order detail by id
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Id is required",
        },
        { status: 400 },
      );
    }

    try {
      const order = await getPaidCheckoutOrder(id);
      return NextResponse.json(
        { success: true, data: order },
        { status: 200 },
      );
    } catch (error) {
      if (!(error instanceof FastApiHttpError)) {
        console.warn("FastAPI paid order request failed");
      }
      const status = getFastApiCheckoutErrorStatus(error);
      return NextResponse.json(
        {
          success: false,
          error: status === 404 ? "Order not found" : "Failed to fetch order",
        },
        { status },
      );
    }
  } catch (error) {
    console.error("Get order detail error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
