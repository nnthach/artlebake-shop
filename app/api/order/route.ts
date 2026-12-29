import {
  createCheckoutOrder,
  getFastApiCheckoutErrorStatus,
  type CheckoutCreateInput,
} from "@/lib/fastapi/checkout";
import { cancelCookie } from "@/lib/fastapi/cancel-cookie";
import { clientIpHeaders } from "@/lib/fastapi/client-ip";
import { FastApiHttpError } from "@/lib/fastapi/http-client";
import { NextRequest, NextResponse } from "next/server";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getFastApiCheckoutItems(
  value: unknown,
): CheckoutCreateInput["items"] | null {
  if (!Array.isArray(value)) return null;

  const items: CheckoutCreateInput["items"] = [];
  for (const item of value) {
    if (
      !isRecord(item) ||
      typeof item.product_id !== "string" ||
      typeof item.quantity !== "number"
    ) {
      return null;
    }
    items.push({ product_id: item.product_id, quantity: item.quantity });
  }
  return items;
}

// create order
export async function POST(req: NextRequest) {
  const res = new NextResponse();

  try {
    // 1. Check body req
    const body = await req.json();
    const {
      name,
      phone,
      email,
      address,
      note,
      city,
      district,
      ward,
      preorder_date_id,
      order_type,
      fulfillment_method,
      items,
      payment_method,
    } = body;

    // 1.1 check user info
    if (!name || !phone || !email) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required customer information",
        },
        { status: 400, headers: res.headers },
      );
    }

    // 1.2 check delivery info
    if (
      fulfillment_method === "delivery" &&
      (!address || !city || !district || !ward)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required delivery information",
        },
        { status: 400, headers: res.headers },
      );
    }

    // 1.3. Check payment method
    if (payment_method !== "payos") {
      return NextResponse.json(
        { success: false, error: "Invalid payment method" },
        { status: 400, headers: res.headers },
      );
    }

    // 1.4 check order items
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Order must have at least one item" },
        { status: 400, headers: res.headers },
      );
    }

    // 1.5 check fulfillment method
    if (fulfillment_method !== "delivery" && fulfillment_method !== "pickup") {
      return NextResponse.json(
        { success: false, error: "Invalid fulfillment method" },
        { status: 400, headers: res.headers },
      );
    }

    // 1.6 check order type
    if (order_type !== "available" && order_type !== "preorder") {
      return NextResponse.json(
        { success: false, error: "Invalid order type" },
        { status: 400, headers: res.headers },
      );
    }

    if (order_type === "preorder" && !preorder_date_id) {
      return NextResponse.json(
        {
          success: false,
          error: "Preorder date is required",
        },
        { status: 400, headers: res.headers },
      );
    }

    if (order_type === "available" && preorder_date_id) {
      return NextResponse.json(
        {
          success: false,
          error: "Available order cannot have preorder date",
        },
        { status: 400, headers: res.headers },
      );
    }
    // end 1.6 check order type

    const checkoutItems = getFastApiCheckoutItems(items);
    if (!checkoutItems) {
      return NextResponse.json(
        { success: false, error: "Invalid order items" },
        { status: 400, headers: res.headers },
      );
    }

    try {
      const order = await createCheckoutOrder(
        {
          name,
          phone,
          email,
          address,
          note,
          city,
          district,
          ward,
          preorder_date_id,
          order_type,
          fulfillment_method,
          payment_method,
          locale: body.locale === "en" ? "en" : "vi",
          items: checkoutItems,
        },
        clientIpHeaders(req),
      );

      const response = NextResponse.json(
        {
          success: true,
          data: {
            id: order.id,
            order_code: order.order_code,
            payment_link: order.payment_link,
          },
        },
        { status: 201, headers: res.headers },
      );
      if (order.cancel_token) {
        response.cookies.set(cancelCookie(order.order_code, order.cancel_token));
      }
      return response;
    } catch (error) {
      if (!(error instanceof FastApiHttpError)) {
        console.warn("FastAPI checkout creation failed");
      }
      const status = getFastApiCheckoutErrorStatus(error);
      return NextResponse.json(
        { success: false, error: "Failed to create order" },
        { status, headers: res.headers },
      );
    }
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500, headers: res.headers },
    );
  }
}
