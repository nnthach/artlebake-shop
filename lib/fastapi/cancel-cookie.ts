/**
 * Remembers, in the browser that placed an order, the proof FastAPI needs to cancel
 * it. Order codes can be guessed, so a code alone must not cancel an order.
 *
 * One cookie per order, so several open tabs do not overwrite each other. It is
 * httpOnly and outlives the payment link (5 minutes); an order that cannot be
 * cancelled here expires on the backend a minute after its link.
 */
const MAX_AGE_SECONDS = 15 * 60;

export function cancelCookieName(orderCode: string) {
  return `order_cancel_${orderCode.replace(/\D/g, "")}`;
}

export function cancelCookie(orderCode: string, token: string) {
  return {
    name: cancelCookieName(orderCode),
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/order",
    maxAge: MAX_AGE_SECONDS,
  };
}
