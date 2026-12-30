export interface SellableProduct {
  id: string;
  name: string;
  price: number | null;
  image_url: string[];
  daily: { remaining_quantity: number; available: boolean };
  preorder: {
    available: boolean;
    schedules: { schedule_id: string; date: string; remaining_quantity: number }[];
  };
}

export type ReceiveMode = "now" | "pickup" | "delivery";
export type StorePayment = "in_store" | "payos";

/** The receive date is a preorder schedule id; this value means today's stock. */
export const TODAY = "";

export function remainingFor(product: SellableProduct, date: string) {
  if (product.price === null) return 0;
  if (date === TODAY) {
    return product.daily.available ? product.daily.remaining_quantity : 0;
  }
  return (
    product.preorder.schedules.find((schedule) => schedule.schedule_id === date)
      ?.remaining_quantity ?? 0
  );
}

export function preorderDates(products: SellableProduct[]) {
  const dates = new Map<string, string>();
  for (const product of products) {
    for (const schedule of product.preorder.schedules) {
      dates.set(schedule.schedule_id, schedule.date);
    }
  }
  return Array.from(dates, ([id, date]) => ({ id, date })).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

/** Chosen cakes that can be sold on this date, never more than what is left. */
export function orderLines(
  products: SellableProduct[],
  quantities: Record<string, number>,
  date: string,
) {
  return products.flatMap((product) => {
    const quantity = Math.min(
      quantities[product.id] ?? 0,
      remainingFor(product, date),
    );
    return quantity > 0 ? [{ product, quantity }] : [];
  });
}

interface AdminOrderInput {
  mode: ReceiveMode;
  date: string;
  payment: StorePayment;
  locale: "vi" | "en";
  lines: ReturnType<typeof orderLines>;
  customer: {
    name: string;
    phone: string;
    note?: string;
    address?: string;
    city?: string;
    district?: string;
    ward?: string;
  };
}

export function adminOrderPayload({
  mode,
  date,
  payment,
  locale,
  lines,
  customer,
}: AdminOrderInput) {
  const name = customer.name.trim();
  return {
    // An empty name lets the API store its walk-in name.
    ...(name ? { name } : {}),
    phone: customer.phone.trim(),
    note: customer.note?.trim() || null,
    fulfillment_method: mode === "delivery" ? "delivery" : "pickup",
    ...(mode === "delivery"
      ? {
          address: customer.address,
          city: customer.city,
          district: customer.district,
          ward: customer.ward,
        }
      : {}),
    order_type: date === TODAY ? "available" : "preorder",
    preorder_date_id: date === TODAY ? null : date,
    payment_method: payment,
    // Paid and in the customer's hands: nothing is left to do for this order.
    handed_over: mode === "now" && payment === "in_store",
    locale,
    items: lines.map(({ product, quantity }) => ({
      product_id: product.id,
      quantity,
    })),
  };
}
