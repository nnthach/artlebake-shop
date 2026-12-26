import { proxyFastApiCron } from "@/lib/fastapi/operations";

export function POST(request: Request) {
  return proxyFastApiCron("publish-menu", request);
}
