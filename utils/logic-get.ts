import { NextRequest } from "next/server";

export const getToday = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
};

export function getSearchParams(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  return {
    is_active: params.get("is_active"),
    status: params.get("status"),
    is_bestseller: params.get("is_bestseller"),
    category_id: params.get("category_id"),
    store_id: params.get("store_id"),
    city: params.get("city"),
    district: params.get("district"),
    type: params.get("type"),
    sort_by: params.get("sort_by") ?? "created_at",
    order: params.get("order") ?? "desc",
    locale: params.get("locale") ?? "vi",
    page: params.get("page") ?? "1",
    limit: params.get("limit") ?? "10",
    search: params.get("search")?.trim() ?? "",
    date: params.get("date") ?? "",
    schedule_id: params.get("schedule_id") ?? "",
    viewType: params.get("viewType") ?? "",
    year: Number(params.get("year")) ?? 0,
    month: Number(params.get("month")) ?? 0,
  };
}
