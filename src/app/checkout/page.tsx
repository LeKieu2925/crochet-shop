import Link from "next/link";
import { Suspense } from "react";
import { CheckoutSkeleton } from "./checkout-skeleton";
import { redirect } from "next/navigation";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { loadCart } from "@/services/cart-order.service";
import { checkoutAction } from "./actions";
import styles from "@/app/cart/shop-flow.module.css";
import { CouponBox } from "@/components/cart/coupon-box";
import { RetryDataButton } from "@/components/layout/catalog-navigation";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

type SearchParams = Promise<{ error?: string; code?: string }>;

export default async function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  const account = await requireSignedInUser();
  return <Suspense fallback={<CheckoutSkeleton />}><CheckoutContent account={account} searchParams={searchParams} /></Suspense>;
}

async function CheckoutContent({ account: { user, profile }, searchParams }: {
  account: Awaited<ReturnType<typeof requireSignedInUser>>;
  searchParams: SearchParams;
}) {
  let cart;
  try { cart = await loadCart(user.id); } catch { return <main className={styles.page}><div className={styles.error} role="alert"><p>Không thể tải giỏ hàng.</p><RetryDataButton /></div></main>; }
  if (!cart.length || cart.some((row) => !row.product)) redirect("/cart");
  const params = await searchParams;
  const total = cart.reduce((sum, row) => sum + Number(row.product!.price) * row.quantity, 0);
  return <main className={styles.page}>
    <h1>Thông tin nhận hàng</h1>
    {params.error === "coupon" ? <p className={styles.error} role="alert">Mã giảm giá vừa thay đổi hoặc không còn đủ điều kiện. Giỏ hàng vẫn được giữ lại; hãy kiểm tra lại mã.</p> : null}
    {params.error === "inventory" ? <p className={styles.error} role="alert">Tồn kho vừa thay đổi hoặc giỏ hàng đã trống. Chưa tạo đơn; hãy kiểm tra lại giỏ hàng.</p> : null}
    {params.error && !["coupon", "inventory"].includes(params.error) ? <p className={styles.error} role="alert">Thông tin chưa hợp lệ hoặc đặt hàng chưa thành công. Giỏ hàng vẫn được giữ lại.</p> : null}
    <div className={styles.checkoutGrid}>
      <form action={checkoutAction} className={styles.form}>
        <CouponBox mode="checkout" initialCode={params.code}/>
        <label>Họ và tên người nhận<input name="name" defaultValue={profile.full_name} minLength={2} maxLength={100} required /></label>
        <label>Số điện thoại<input name="phone" type="tel" defaultValue={profile.phone ?? ""} minLength={8} maxLength={20} required /></label>
        <label>Địa chỉ giao hàng<textarea name="address" defaultValue={profile.default_address ?? ""} minLength={8} maxLength={500} required rows={3} /></label>
        <label>Ghi chú<textarea name="note" maxLength={1000} rows={3} /></label>
        <fieldset><legend>Thanh toán</legend><label className={styles.radio}><input type="radio" checked readOnly /> Thanh toán khi nhận hàng (COD)</label></fieldset>
        <button className={styles.primary} type="submit">Xác nhận đặt hàng</button>
      </form>
      <section className={styles.summary}><h2>Đơn hàng</h2>{cart.map((row) => <p key={row.id}>{row.product!.name} × {row.quantity} <strong>{money.format(Number(row.product!.price) * row.quantity)}</strong></p>)}<p>Tổng thanh toán <strong>{money.format(total)}</strong></p><Link href="/cart">Quay lại giỏ hàng</Link></section>
    </div>
  </main>;
}
