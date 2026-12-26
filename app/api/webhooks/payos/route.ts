import { proxyFastApiPayosWebhook } from "@/lib/fastapi/operations";

export function POST(request: Request) {
  return proxyFastApiPayosWebhook(request);
}
