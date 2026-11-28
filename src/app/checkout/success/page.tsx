import Link from "next/link";
import { requireSignedInUser } from "@/lib/auth/permissions";
import styles from "@/app/cart/shop-flow.module.css";

export default async function CheckoutSuccess({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  await requireSignedInUser();
  const { code } = await searchParams;
  return <main className={styles.page}><section className={styles.panel}><h1>Đặt hàng thành công</h1><p>Đơn hàng <strong>{code ?? ""}</strong> đã được tạo với phương thức thanh toán COD.</p><Link href="/account/orders">Theo dõi đơn hàng</Link> · <Link href="/products">Tiếp tục mua sắm</Link></section></main>;
}
