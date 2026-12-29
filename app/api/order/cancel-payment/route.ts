import { NextRequest, NextResponse } from "next/server";
import {
  cancelCheckoutPayment,
  getFastApiCheckoutErrorStatus,
} from "@/lib/fastapi/checkout";
import { cancelCookieName } from "@/lib/fastapi/cancel-cookie";
import { FastApiHttpError } from "@/lib/fastapi/http-client";

export async function POST(req: NextRequest) {
  try {
    const { orderCode } = await req.json();

    if (!orderCode) {
      return NextResponse.json(
        {
          success: false,
          error: "Order code is required",
        },
        { status: 400 },
      );
    }

    if (typeof orderCode !== "string" && typeof orderCode !== "number") {
      return NextResponse.json(
        { success: false, error: "Order code is required" },
        { status: 400 },
      );
    }

    try {
      const result = await cancelCheckoutPayment(
        String(orderCode),
        req.cookies.get(cancelCookieName(String(orderCode)))?.value,
      );
      return NextResponse.json(
        {
          success: true,
          message:
            result.status === "paid"
              ? "Order has already been paid"
              : "Order cancelled",
        },
        { status: 200 },
      );
    } catch (error) {
      if (!(error instanceof FastApiHttpError)) {
        console.warn("FastAPI payment cancellation failed");
      }
      const status = getFastApiCheckoutErrorStatus(error);
      return NextResponse.json(
        {
          success: false,
          error: status === 404 ? "Order not found" : "Failed to cancel order",
        },
        { status },
      );
    }
  } catch (error) {
    console.error("Cancel payment error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
