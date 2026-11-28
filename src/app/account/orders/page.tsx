import Link from "next/link";
import { Badge, Group, Stack } from "@mantine/core";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { orderLabels, paymentLabels } from "@/lib/order-status";
import { customerOrderPageSize, getCustomerOrders } from "@/services/order.service";
import styles from "../account.module.css";

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export default async function CustomerOrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: requestedPage } = await searchParams;
  const number = Number(requestedPage ?? 1);
  const page = Number.isSafeInteger(number) && number > 0 && number <= Math.floor(Number.MAX_SAFE_INTEGER / customerOrderPageSize)
    ? number : 1;
  const path = page > 1 ? `/account/orders?page=${page}` : "/account/orders";
  const { supabase, user } = await requireSignedInUser(path);
  const { data, count, error } = await getCustomerOrders(supabase, user.id, page);
  const lastPage = Math.max(1, Math.ceil((count ?? 0) / customerOrderPageSize));

  return (
    <main className={styles.page}>
      <section className={styles.section} aria-labelledby="customer-orders-title">
        <Stack>
          <Link href="/account">← Tài khoản</Link>
          <h1 id="customer-orders-title">Đơn hàng của tôi</h1>
          {error ? <div className={styles.notice} role="alert"><p>Không thể tải đơn hàng.</p><RetryDataButton /></div> : (
            <>
              {data.length ? (
                <ul className={styles.orderList}>
                  {data.map((order) => (
                    <li className={styles.orderItem} key={order.id}>
                      <Stack gap={6}>
                        <Link href={`/account/orders/${order.id}`}><strong>{order.order_code}</strong></Link>
                        <span>{date.format(new Date(order.created_at))} · {currency.format(order.total_amount)}</span>
                        <Group gap="xs">
                          <Badge variant="light">{orderLabels[order.status]}</Badge>
                          <span>{paymentLabels[order.payment_status]}</span>
                        </Group>
                      </Stack>
                    </li>
                  ))}
                </ul>
              ) : <p>{page === 1 ? "Bạn chưa có đơn hàng." : "Trang này không có đơn hàng."}</p>}
              {page > 1 || lastPage > 1 ? (
                <Group component="nav" aria-label="Phân trang đơn hàng">
                  {page > 1 && <Link href={`/account/orders?page=${Math.min(page - 1, lastPage)}`}>← Trang trước</Link>}
                  {page <= lastPage && <span>Trang {page} / {lastPage}</span>}
                  {page < lastPage && <Link href={`/account/orders?page=${page + 1}`}>Trang sau →</Link>}
                </Group>
              ) : null}
            </>
          )}
        </Stack>
      </section>
    </main>
  );
}
