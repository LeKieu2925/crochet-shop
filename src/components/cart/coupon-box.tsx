"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "@/app/cart/shop-flow.module.css";

type Preview = { code: string; name: string; subtotal: number; eligibleSubtotal: number; discountAmount: number; totalAmount: number };
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export function CouponBox({ mode, initialCode = "" }: { mode: "cart" | "checkout"; initialCode?: string }) {
  const [code, setCode] = useState(initialCode.toUpperCase()), [preview, setPreview] = useState<Preview | null>(null), [error, setError] = useState(""), [pending, setPending] = useState(false);
  async function apply() {
    setPending(true); setError(""); setPreview(null);
    try {
      const response = await fetch("/api/coupons/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
      const result = await response.json() as { preview?: Preview; error?: string };
      if (!response.ok || !result.preview) throw new Error(result.error ?? "Không thể kiểm tra mã giảm giá.");
      setCode(result.preview.code); setPreview(result.preview);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Không thể kiểm tra mã giảm giá."); }
    finally { setPending(false); }
  }
  return <section className={styles.couponBox} aria-label="Mã giảm giá">
    <h3>Mã giảm giá</h3>
    <div className={styles.couponEntry}><label htmlFor={`coupon-code-${mode}`}>Nhập mã ưu đãi<input id={`coupon-code-${mode}`} value={code} maxLength={40} autoCapitalize="characters" onChange={(event) => { setCode(event.currentTarget.value.toUpperCase()); setPreview(null); setError(""); }} placeholder="Ví dụ: LENXINH" /></label><button type="button" onClick={() => void apply()} disabled={pending || !code.trim()}>{pending ? "Đang kiểm tra…" : "Áp dụng"}</button></div>
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    {preview ? <div className={styles.couponResult} role="status"><p><strong>{preview.code}</strong> · {preview.name}</p><p>Giảm giá dự kiến <strong>−{money.format(preview.discountAmount)}</strong></p><p>Tổng sau giảm <strong>{money.format(preview.totalAmount)}</strong></p><small>Mã được kiểm tra lại cùng giá và tồn kho khi bạn xác nhận đặt hàng.</small></div> : null}
    {mode === "cart" && preview ? <Link className={styles.couponContinue} href={`/checkout?coupon=${encodeURIComponent(preview.code)}`}>Tiếp tục thanh toán với mã này →</Link> : null}
    {mode === "checkout" ? <input type="hidden" name="coupon_code" value={code.trim()}/> : null}
  </section>;
}
