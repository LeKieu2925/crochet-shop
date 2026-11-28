import Link from "next/link";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { loadCart } from "@/services/cart-order.service";
import { removeCartAction, updateCartAction } from "./actions";
import { CouponBox } from "@/components/cart/coupon-box";
import styles from "./shop-flow.module.css";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export default async function CartPage({ searchParams }: { searchParams: Promise<{ error?: string; added?: string; updated?: string; removed?: string; coupon?: string }> }) {
  const { user } = await requireSignedInUser();
  const query = await searchParams;
  let cart;
  try { cart = await loadCart(user.id); } catch { cart = null; }
  const total = cart?.reduce((sum, row) => sum + (row.product ? Number(row.product.price) * row.quantity : 0), 0) ?? 0;

  return <main className={styles.page}>
    <h1>Giỏ hàng</h1>
    {query.error ? <p className={styles.error} role="alert">Thao tác chưa thành công. Kiểm tra tồn kho và thử lại.</p> : null}
    {query.added || query.updated || query.removed ? <p className={styles.success} role="status">Giỏ hàng đã được cập nhật.</p> : null}
    {cart === null ? <p className={styles.error}>Không tải được giỏ hàng. Hãy tải lại trang.</p> : !cart.length ? <section className={styles.panel}><p>Giỏ hàng đang trống.</p><Link href="/products">Khám phá sản phẩm</Link></section> : <>
      <div className={styles.lines}>{cart.map((row) => <section className={styles.line} key={row.id}>
        <div><h2>{row.product?.name ?? "Sản phẩm không còn khả dụng"}</h2><p>{row.color || "Màu mặc định"} · {row.product ? money.format(row.product.price) : "Không có giá"}</p></div>
        <form action={updateCartAction} className={styles.inlineForm}><input type="hidden" name="itemId" value={row.id} /><label>Số lượng <input name="quantity" type="number" min="1" max="99" defaultValue={row.quantity} required /></label><button>Cập nhật</button></form>
        <strong>{row.product ? money.format(Number(row.product.price) * row.quantity) : "—"}</strong>
        <form action={removeCartAction}><input type="hidden" name="itemId" value={row.id} /><button className={styles.linkButton}>Xóa</button></form>
      </section>)}</div>
      <section className={styles.summary}><p>Tạm tính <strong>{money.format(total)}</strong></p><p>Phí giao hàng sẽ được xác nhận khi xử lý đơn.</p><CouponBox mode="cart" initialCode={query.coupon}/><Link className={styles.primary} href="/checkout">Tiến hành đặt hàng</Link></section>
    </>}
  </main>;
}
