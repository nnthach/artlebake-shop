import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { NextRequest } from "next/server";
import { POST as signIn } from "@/app/api/auth/signin/route";
import { POST as createOrder } from "@/app/api/order/route";

const originalFetch = globalThis.fetch;
const original = {
  FASTAPI_BASE_URL: process.env.FASTAPI_BASE_URL,
  PROXY_SHARED_SECRET: process.env.PROXY_SHARED_SECRET,
};

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const [name, value] of Object.entries(original)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

const signInBody = { email: "admin@example.test", password: "synthetic" };
const orderBody = {
  name: "Synthetic Customer",
  phone: "0901234567",
  email: "customer@example.test",
  order_type: "available",
  fulfillment_method: "pickup",
  payment_method: "payos",
  items: [{ product_id: "22222222-2222-4222-8222-222222222222", quantity: 1 }],
};

/** Calls the handler while FastAPI answers 429; returns the reply and what was sent. */
async function callLimited(
  handler: (request: NextRequest) => Promise<Response>,
  body: unknown,
  secret?: string,
) {
  process.env.FASTAPI_BASE_URL = "http://fastapi.test";
  if (secret) process.env.PROXY_SHARED_SECRET = secret;
  else delete process.env.PROXY_SHARED_SECRET;

  let sent = new Headers();
  globalThis.fetch = async (_input, init) => {
    sent = new Headers(init?.headers);
    return Response.json({ success: false, message: "slow down" }, { status: 429 });
  };

  const response = await handler(
    new NextRequest("http://localhost/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "203.0.113.7, 10.0.0.1",
        // a browser must not be able to choose these
        "x-client-ip": "198.51.100.9",
        "x-proxy-secret": "forged",
      },
      body: JSON.stringify(body),
    }),
  );
  return { response, sent };
}

for (const [name, handler, body] of [
  ["sign-in", signIn, signInBody],
  ["order", createOrder, orderBody],
] as const) {
  test(`${name} sends the customer address with the secret and keeps 429`, async () => {
    const { response, sent } = await callLimited(handler, body, "server-secret");

    assert.equal(sent.get("x-client-ip"), "203.0.113.7");
    assert.equal(sent.get("x-proxy-secret"), "server-secret");
    assert.equal(response.status, 429);
    assert.ok(!(await response.text()).includes("server-secret"));
  });

  test(`${name} sends no address without the secret`, async () => {
    const { sent } = await callLimited(handler, body);

    assert.equal(sent.get("x-client-ip"), null);
    assert.equal(sent.get("x-proxy-secret"), null);
  });
}
