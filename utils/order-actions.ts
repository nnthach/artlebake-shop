import { OrderEnum, PaymentStatusEnum } from "../enums/order-status.enum";

interface OrderState {
  status: string;
  payment_status: string;
}

// The same rules the API enforces with 409, so the buttons never offer a refused action.

export const canMarkDelivered = (order: OrderState) =>
  order.status === OrderEnum.Confirmed &&
  order.payment_status === PaymentStatusEnum.Paid;

export const canCancelOrder = (order: OrderState) =>
  order.status !== OrderEnum.Cancelled &&
  order.status !== OrderEnum.Delivered &&
  order.payment_status !== PaymentStatusEnum.Paid &&
  order.payment_status !== PaymentStatusEnum.Refunded;
