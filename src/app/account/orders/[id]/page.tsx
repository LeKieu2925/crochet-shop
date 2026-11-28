import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Group, Stack } from "@mantine/core";
import { CustomerOrderForm } from "@/components/account/customer-order-form";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { getCustomerOrderAction, orderHistoryLabel, orderLabels, paymentLabels } from "@/lib/order-status";
import { getCustomerOrder, isOrderId } from "@/services/order.service";
import styles from "../../account.module.css";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export default async function CustomerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isOrderId(id)) notFound();
  const { supabase, user } = await requireSignedInUser(`/account/orders/${id}`);
  const result = await getCustomerOrder(supabase, user.id, id).then((order) => ({ order }), () => null);
  if (result && !result.order) notFound();
  const order = result?.order;
  const action = order && getCustomerOrderAction(order.status, order.payment_status);

  return (
    <main className={styles.page}>
      <section className={styles.section} aria-labelledby="customer-order-title">
        <Stack>
          <Link href="/account/orders">← Đơn hàng của tôi</Link>
          <h1 id="customer-order-title">{order ? `Đơn hàng ${order.order_code}` : "Chi tiết đơn hàng"}</h1>
          {order ? (
            <>
              <Group gap="xs">
                <Badge variant="light">{orderLabels[order.status]}</Badge>
                <span>{paymentLabels[order.payment_status]}</span>
              </Group>
              <p>Đặt lúc {date.format(new Date(order.created_at))}</p>
              <div>
                <h2>Người nhận</h2>
                <p>{order.recipient_name} · {order.recipient_phone}<br />{order.shipping_address}</p>
              </div>
              <div>
                <h2>Sản phẩm</h2>
                <ul className={styles.orderList}>
                  {order.items.map((item) => (
                    <li className={styles.orderItem} key={item.id}>
                      <span>{item.product_name_snapshot}{item.color ? ` · ${item.color}` : ""} × {item.quantity}</span>
                      <span>{currency.format(item.subtotal)}</span>
                    </li>
                  ))}
                </ul>
                <p><strong>Tổng cộng {currency.format(order.total_amount)}</strong></p>
              </div>
              <div>
                <h2>Theo dõi đơn hàng</h2>
                {order.historyUnavailable ? <p>Chưa tải được lịch sử trạng thái. Trạng thái hiện tại hiển thị ở trên.</p>
                  : order.history.length ? (
                    <ol className={styles.orderList}>
                      {order.history.map((entry) => (
                        <li className={styles.orderItem} key={entry.id}>
                          <div>
                            <strong>{orderHistoryLabel(entry.new_status, "ORDER")}</strong>
                            {entry.note && <p>{entry.note}</p>}
                          </div>
                          <time dateTime={entry.created_at}>{date.format(new Date(entry.created_at))}</time>
                        </li>
                      ))}
                    </ol>
                  ) : <p>Chưa có lịch sử trạng thái cho đơn này.</p>}
              </div>
              {action && <CustomerOrderForm key={action} id={order.id} status={action} />}
            </>
          ) : <div className={styles.notice} role="alert"><p>Không thể tải chi tiết đơn hàng.</p><RetryDataButton /></div>}
        </Stack>
      </section>
    </main>
  );
}
