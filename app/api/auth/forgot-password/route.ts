import { NextRequest, NextResponse } from "next/server";
import { fastApiAuthErrorStatus, fastApiForgotPassword } from "@/lib/fastapi/auth";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const email =
    typeof body === "object" && body !== null ? Reflect.get(body, "email") : null;

  if (typeof email !== "string") {
    return NextResponse.json(
      { success: false, error: "Email is required." },
      { status: 400 },
    );
  }

  try {
    await fastApiForgotPassword(request, email);
    return NextResponse.json({ success: true });
  } catch (error) {
    const status = fastApiAuthErrorStatus(error);
    if (status === 502) console.warn("FastAPI forgot password failed");
    return NextResponse.json(
      {
        success: false,
        error:
          status === 429
            ? "Too many attempts. Please try again in a minute."
            : "Failed to request a temporary password.",
      },
      { status },
    );
  }
}
