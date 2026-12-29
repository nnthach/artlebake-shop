import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { NextRequest } from "next/server";
import { POST as cancelOrder } from "@/app/api/order/cancel-payment/route";
import { POST as createOrder } from "@/app/api/order/route";

const originalFetch = globalThis.fetch;
const originalBaseUrl = process.env.FASTAPI_BASE_URL;
const ORDER_CODE = "1763370000000123";
const ORDER_ID = "11111111-1111-4111-8111-111111111111";

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalBaseUrl === undefined) delete process.env.FASTAPI_BASE_URL;
  else process.env.FASTAPI_BASE_URL = originalBaseUrl;
});

function mockFastApi(data: unknown) {
  process.env.FASTAPI_BASE_URL = "http://fastapi.test";
  const bodies: unknown[] = [];
  globalThis.fetch = async (_input, init) => {
    bodies.push(JSON.parse(String(init?.body)));
    return Response.json({ success: true, message: "ok", data });
  };
  return bodies;
}

function post(path: string, body: unknown, cookie?: string) {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

test("the cancel proof goes to an httpOnly cookie, not to the page", async () => {
  mockFastApi({
    id: ORDER_ID,
    order_code: ORDER_CODE,
    payment_link: "https://pay.example.test/checkout",
    cancel_token: "secret-proof",
  });

  const response = await createOrder(
    post("/api/order", {
      name: "Synthetic Customer",
      phone: "0901234567",
      email: "customer@example.test",
      order_type: "available",
      fulfillment_method: "pickup",
      payment_method: "payos",
      items: [{ product_id: "22222222-2222-4222-8222-222222222222", quantity: 1 }],
    }),
  );

  assert.equal(response.status, 201);
  assert.ok(!(await response.text()).includes("secret-proof"));
  const cookie = response.headers.get("set-cookie") ?? "";
  assert.match(cookie, new RegExp(`^order_cancel_${ORDER_CODE}=secret-proof;`));
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=lax/i);
  assert.match(cookie, /Path=\/api\/order/i);
});

test("cancelling sends the proof of that order only", async () => {
  const bodies = mockFastApi({ order_id: ORDER_ID, status: "failed" });
  const cookie = `order_cancel_999=other; order_cancel_${ORDER_CODE}=secret-proof`;

  await cancelOrder(
    post("/api/order/cancel-payment", { orderCode: ORDER_CODE }, cookie),
  );
  await cancelOrder(
    post(
      "/api/order/cancel-payment",
      { orderCode: ORDER_CODE, cancel_token: "from-body" },
      "order_cancel_999=other",
    ),
  );

  assert.deepEqual(bodies, [
    { order_code: ORDER_CODE, cancel_token: "secret-proof" },
    { order_code: ORDER_CODE },
  ]);
});
