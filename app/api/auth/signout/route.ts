import { NextRequest, NextResponse } from "next/server";
import {
  appendFastApiAuthCookies,
  fastApiAuthErrorStatus,
  fastApiLogout,
  hasFastApiAuthCookie,
} from "@/lib/fastapi/auth";

export async function POST(req: NextRequest) {
  // without a session cookie there is no session to end
  if (!hasFastApiAuthCookie(req)) {
    return NextResponse.json({ success: true }, { status: 200 });
  }

  try {
    const response = await fastApiLogout(req);
    const result = NextResponse.json({ success: true }, { status: 200 });
    appendFastApiAuthCookies(response, result.headers);
    return result;
  } catch (error) {
    const status = fastApiAuthErrorStatus(error);
    if (status === 502) console.warn("FastAPI auth sign-out failed");
    return NextResponse.json(
      { success: false, error: "Logout failed." },
      { status },
    );
  }
}
