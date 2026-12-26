import { proxyFastApiCron } from "@/lib/fastapi/operations";

export function POST(request: Request) {
  return proxyFastApiCron("close-daily-inventories", request);
}
