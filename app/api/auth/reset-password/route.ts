import { NextRequest, NextResponse } from "next/server";
import {
  appendFastApiAuthCookies,
  fastApiAuthErrorStatus,
  fastApiResetPassword,
} from "@/lib/fastapi/auth";

const ERRORS: Record<number, string> = {
  400: "The new password must differ from the temporary one.",
  401: "The temporary password is wrong or has expired.",
  403: "Account is disabled.",
  429: "Too many attempts. Please try again in a minute.",
};

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const field = (name: string) =>
    typeof body === "object" && body !== null ? Reflect.get(body, name) : null;
  const email = field("email");
  const temporaryPassword = field("temporaryPassword");
  const newPassword = field("newPassword");

  if (
    typeof email !== "string" ||
    typeof temporaryPassword !== "string" ||
    typeof newPassword !== "string" ||
    // checked before the temporary password is used up
    newPassword.length < 8 ||
    newPassword.length > 128
  ) {
    return NextResponse.json(
      { success: false, error: "Invalid email or password." },
      { status: 400 },
    );
  }

  try {
    const session = await fastApiResetPassword(
      request,
      email,
      temporaryPassword,
      newPassword,
    );
    const result = NextResponse.json({
      success: true,
      data: { user: session?.user ?? null },
    });
    if (session) appendFastApiAuthCookies(session.response, result.headers);
    return result;
  } catch (error) {
    const status = fastApiAuthErrorStatus(error);
    if (status === 502) console.warn("FastAPI password reset failed");
    return NextResponse.json(
      { success: false, error: ERRORS[status] ?? "Failed to reset password." },
      { status },
    );
  }
}
