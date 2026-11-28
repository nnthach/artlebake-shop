import { NextRequest, NextResponse } from "next/server";

function isProductWriteRequest(request: NextRequest) {
  const match = request.nextUrl.pathname.match(
    /^\/api\/admin\/products(?:\/([^/]+)(?:\/(disabled|restore|delete))?)?$/,
  );
  if (!match) return false;

  const [, productId, action] = match;
  const method = request.method.toUpperCase();

  if (!productId) return method === "POST";
  if (!action) return method === "PUT";
  if (action === "disabled" || action === "restore") return method === "PATCH";
  return action === "delete" && method === "DELETE";
}

export function middleware(request: NextRequest) {
  const globalAdminEnabled = process.env.FASTAPI_ADMIN_ENABLED === "true";
  const productWritesEnabled =
    process.env.FASTAPI_PRODUCT_WRITES_ENABLED === "true" &&
    isProductWriteRequest(request);
  if (!globalAdminEnabled && !productWritesEnabled) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const destination = request.nextUrl.clone();
  const adminPrefix = "/api/admin/";

  if (pathname.startsWith(adminPrefix)) {
    destination.pathname = `/api/fastapi-admin/${pathname.slice(adminPrefix.length)}`;
  } else if (globalAdminEnabled && pathname === "/api/upload") {
    destination.pathname = "/api/fastapi-admin/uploads/images";
  } else {
    return NextResponse.next();
  }

  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/api/admin/:path*", "/api/upload"],
};
