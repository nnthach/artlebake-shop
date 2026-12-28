import { NextRequest, NextResponse } from "next/server";
import {
  appendFastApiAuthCookies,
  fastApiAuthErrorStatus,
  fastApiLogin,
} from "@/lib/fastapi/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json(
        { success: false, error: "Email and password are required." },
        { status: 400 },
      );
    }

    try {
      const { response, user } = await fastApiLogin(req, email, password);
      const result = NextResponse.json(
        { success: true, data: { user } },
        { status: response.status },
      );
      appendFastApiAuthCookies(response, result.headers);
      return result;
    } catch (error) {
      const status = fastApiAuthErrorStatus(error);
      if (status === 502) console.warn("FastAPI auth sign-in failed");
      return NextResponse.json(
        {
          success: false,
          error:
            status === 401
              ? "Invalid email or password."
              : status === 403
                ? "Account is disabled."
                : status === 429
                  ? "Too many attempts. Please try again in a minute."
                  : "Sign-in failed.",
        },
        { status },
      );
    }
  } catch (error) {
    console.error("Error signing in:", error);
    return NextResponse.json(
      { success: false, error: "Failed to sign in." },
      { status: 500 },
    );
  }
}
