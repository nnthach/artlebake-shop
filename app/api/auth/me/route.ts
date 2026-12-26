import { NextRequest, NextResponse } from "next/server";
import {
  appendFastApiAuthCookies,
  fastApiAuthErrorStatus,
  fastApiCurrentUser,
  hasFastApiAuthCookie,
} from "@/lib/fastapi/auth";

export async function GET(req: NextRequest) {
  // without a session cookie the visitor is signed out: no upstream call needed
  if (!hasFastApiAuthCookie(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const { response, user } = await fastApiCurrentUser(req);
    const result = NextResponse.json(
      { success: true, data: { user } },
      { status: response.status },
    );
    appendFastApiAuthCookies(response, result.headers);
    return result;
  } catch (error) {
    const status = fastApiAuthErrorStatus(error);
    if (status === 502) console.warn("FastAPI auth current-user request failed");
    return NextResponse.json(
      {
        success: false,
        error: status === 401 ? "Unauthorized" : "Failed to fetch user.",
      },
      { status },
    );
  }
}
