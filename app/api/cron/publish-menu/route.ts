import { proxyFastApiCron } from "@/lib/fastapi/operations";

export async function POST(request: Request) {
  const fastApiResponse = await proxyFastApiCron("publish-menu", request);
  if (fastApiResponse) return fastApiResponse;

  // legacy stack loads only when FastAPI forwarding is off
  const { deleteCacheByResource } = await import("@/lib/redis-cache");
  const { supabaseAdmin } = await import("@/lib/supabase");

  const { error } = await supabaseAdmin.rpc("publish_daily_menu");

  if (error) throw error;

  void deleteCacheByResource("products");

  return Response.json({ success: true });
}
