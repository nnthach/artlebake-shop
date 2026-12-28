/**
 * Headers that tell FastAPI which customer a proxied request belongs to, so its
 * rate limits count each customer instead of this server.
 *
 * Vercel overwrites `x-forwarded-for`, so a browser cannot forge the address.
 * FastAPI trusts it only together with PROXY_SHARED_SECRET (server-only: never
 * rename it to NEXT_PUBLIC_*). Without the secret nothing is sent.
 */
export function clientIpHeaders(request: Request): Record<string, string> {
  const secret = process.env.PROXY_SHARED_SECRET;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();

  if (!secret || !ip) return {};
  return { "X-Client-IP": ip, "X-Proxy-Secret": secret };
}
