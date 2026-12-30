import { OrderEnum, PaymentStatusEnum } from "../enums/order-status.enum";
import { formatDateTime } from "./format-date";

interface OrderState {
  status: string;
  payment_status: string;
  payment_method: string | null;
  created_at: string;
}

// The same rules the API enforces with 409, so the buttons never offer a refused action.

export const canMarkDelivered = (order: OrderState) =>
  order.status === OrderEnum.Confirmed &&
  order.payment_status === PaymentStatusEnum.Paid;

/** The store holds the money itself, so it can undo the sale on the same day. */
const isPaidAtStoreToday = (order: OrderState) =>
  order.payment_method === "in_store" &&
  order.payment_status === PaymentStatusEnum.Paid &&
  formatDateTime(order.created_at).date === formatDateTime(new Date()).date;

export const canCancelOrder = (order: OrderState) =>
  order.status !== OrderEnum.Cancelled &&
  order.status !== OrderEnum.Delivered &&
  order.payment_status !== PaymentStatusEnum.Refunded &&
  (order.payment_status !== PaymentStatusEnum.Paid || isPaidAtStoreToday(order));
