"use server";

import { redirect } from "next/navigation";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { placeCodOrder } from "@/services/cart-order.service";

export async function checkoutAction(formData: FormData) {
  const { user } = await requireSignedInUser();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const couponCode = String(formData.get("coupon_code") ?? "").trim().toUpperCase();
  if (name.length < 2 || name.length > 100 || !/^[0-9+() .-]{8,20}$/.test(phone) || address.length < 8 || address.length > 500 || note.length > 1000 || couponCode.length > 40 || couponCode && !/^[A-Z0-9_-]{2,40}$/.test(couponCode)) redirect("/checkout?error=invalid");
  try {
    const order = await placeCodOrder(user.id, { name, phone, address, note }, couponCode);
    redirect(`/checkout/success?code=${encodeURIComponent(order.order_code)}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    if (error instanceof Error && error.message.startsWith("COUPON:")) redirect(`/checkout?error=coupon&code=${encodeURIComponent(couponCode)}`);
    if (error instanceof Error && ["INVENTORY_CHANGED", "CART_EMPTY"].includes(error.message)) redirect("/checkout?error=inventory");
    redirect("/checkout?error=failed");
  }
}
