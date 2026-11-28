import { Constants, type Database } from "@/types/database.types";

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];
export const orderStatuses = Constants.public.Enums.order_status;
export const paymentStatuses = Constants.public.Enums.payment_status;

export const orderLabels: Record<OrderStatus, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PREPARING: "Đang chuẩn bị hàng",
  SHIPPING: "Đã gửi hàng",
  COMPLETED: "Đã nhận hàng",
  CANCELLED: "Đã hủy",
  RETURN_REQUESTED: "Đang chờ xử lý trả hàng",
  RETURNED: "Đã trả hàng",
  RETURN_REJECTED: "Yêu cầu trả hàng bị từ chối",
};

export const paymentLabels: Record<PaymentStatus, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  REFUNDED: "Đã hoàn tiền",
};

export function orderHistoryLabel(status: string, kind: string) {
  return (kind === "ORDER" ? orderLabels[status as OrderStatus] : paymentLabels[status as PaymentStatus]) ?? status;
}

export const adminOrderActions: Partial<Record<OrderStatus, Partial<Record<OrderStatus, string>>>> = {
  PENDING: { CONFIRMED: "Xác nhận đơn", CANCELLED: "Hủy đơn" },
  CONFIRMED: { PREPARING: "Chuẩn bị hàng", CANCELLED: "Hủy đơn" },
  PREPARING: { SHIPPING: "Đánh dấu đã gửi hàng", CANCELLED: "Hủy đơn" },
  SHIPPING: { COMPLETED: "Đánh dấu đã nhận hàng" },
  COMPLETED: { RETURN_REQUESTED: "Mở yêu cầu trả hàng" },
  RETURN_REQUESTED: { RETURNED: "Xác nhận đã nhận hàng trả", RETURN_REJECTED: "Từ chối trả hàng" },
};

export const customerOrderActions = {
  CANCELLED: "Hủy đơn hàng",
  COMPLETED: "Xác nhận đã nhận hàng",
  RETURN_REQUESTED: "Gửi yêu cầu trả hàng",
} as const;

export type CustomerOrderStatus = keyof typeof customerOrderActions;

export function getCustomerOrderAction(status: OrderStatus, payment: PaymentStatus): CustomerOrderStatus | null {
  if (status === "PENDING" && payment === "UNPAID") return "CANCELLED";
  if (status === "SHIPPING") return "COMPLETED";
  if (status === "COMPLETED") return "RETURN_REQUESTED";
  return null;
}
