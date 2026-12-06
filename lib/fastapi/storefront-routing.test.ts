import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { NextRequest } from "next/server";
import { GET as products } from "@/app/api/products/route";
import { GET as menu } from "@/app/api/products/menu/route";
import { GET as categories } from "@/app/api/categories/route";

const originalFetch = globalThis.fetch;
const originalBaseUrl = process.env.FASTAPI_BASE_URL;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalBaseUrl === undefined) delete process.env.FASTAPI_BASE_URL;
  else process.env.FASTAPI_BASE_URL = originalBaseUrl;
});

test("storefront reads use FastAPI even without is_active=true (no Supabase fallback)", async () => {
  process.env.FASTAPI_BASE_URL = "http://fastapi.test";
  const upstream: string[] = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    upstream.push(url.pathname);
    const limit = Number(url.searchParams.get("limit") ?? 10);
    return Response.json({
      success: true,
      message: "ok",
      data: [],
      pagination: { page: 1, limit, total_items: 0, total_pages: 0 },
      preorder_range: { start_date: "2026-12-04", end_date: "2026-12-10" },
    });
  };

  for (const [handler, url] of [
    [products, "http://localhost/api/products?search=cake"],
    [menu, "http://localhost/api/products/menu?search=cake"],
    [categories, "http://localhost/api/categories"],
  ] as const) {
    const response = await handler(new NextRequest(url));
    assert.equal(response.status, 200, url);
  }
  assert.deepEqual(upstream, [
    "/store-front/products",
    "/store-front/menu",
    "/store-front/categories",
  ]);
});
