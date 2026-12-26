import { NextRequest, NextResponse } from "next/server";
import {
  getFastApiCheckoutErrorStatus,
  getCheckoutPaymentStatus,
} from "@/lib/fastapi/checkout";
import { FastApiHttpError } from "@/lib/fastapi/http-client";

export async function GET(req: NextRequest) {
  try {
    const orderCode = req.nextUrl.searchParams.get("orderCode");

    if (!orderCode) {
      return NextResponse.json(
        { success: false, error: "orderCode is required" },
        { status: 400 },
      );
    }

    try {
      const data = await getCheckoutPaymentStatus(orderCode);
      return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (error) {
      if (!(error instanceof FastApiHttpError)) {
        console.warn("FastAPI payment status request failed");
      }
      const status = getFastApiCheckoutErrorStatus(error);
      return NextResponse.json(
        { success: false, error: status === 404 ? "Order not found" : "Failed to get payment status" },
        { status },
      );
    }
  } catch (error) {
    console.error("Check payment status error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      {
        status: 500,
      },
    );
  }
}
