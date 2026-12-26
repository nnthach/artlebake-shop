import { NextRequest, NextResponse } from "next/server";

const ADMIN_PREFIX = "/api/admin/";

// Admin pages call /api/admin/* and /api/upload; FastAPI serves both.
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const destination = request.nextUrl.clone();

  if (pathname.startsWith(ADMIN_PREFIX)) {
    destination.pathname = `/api/fastapi-admin/${pathname.slice(ADMIN_PREFIX.length)}`;
  } else if (pathname === "/api/upload") {
    destination.pathname = "/api/fastapi-admin/uploads/images";
  } else {
    return NextResponse.next();
  }

  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/api/admin/:path*", "/api/upload"],
};
