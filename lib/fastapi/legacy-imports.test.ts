import assert from "node:assert/strict";
import { test } from "node:test";

// Routes that forward to FastAPI must not touch Supabase, Redis, BullMQ or PayOS
// on load: qc-api runs without the legacy stack.
test("FastAPI-forwarding routes load and forward without legacy Supabase config", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "";
  process.env.SUPABASE_SECRET_KEY = "";
  process.env.FASTAPI_BASE_URL = "http://fastapi.test";
  process.env.FASTAPI_CHECKOUT_ENABLED = "true";
  process.env.FASTAPI_CRON_ENABLED = "true";
  process.env.CRON_SECRET = "test-cron-secret";
  globalThis.fetch = async () => Response.json({ success: true, error: 0, message: "ok" });

  const webhook = await import("@/app/api/webhooks/payos/route");
  const response = await webhook.POST(
    new Request("http://localhost/api/webhooks/payos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }) as never,
  );
  assert.equal(response.status, 200);

  for (const job of ["close-daily-inventories", "close-preorder", "publish-menu"]) {
    const route = await import(`@/app/api/cron/${job}/route`);
    const cron = await route.POST(
      new Request(`http://localhost/api/cron/${job}`, {
        method: "POST",
        headers: { Authorization: "Bearer test-cron-secret" },
      }),
    );
    assert.equal(cron.status, 200, job);
  }
});
