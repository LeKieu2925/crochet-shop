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
  if (name.length < 2 || name.length > 100 || !/^[0-9+() .-]{8,20}$/.test(phone) || address.length < 8 || address.length > 500 || note.length > 1000) redirect("/checkout?error=invalid");
  try {
    const order = await placeCodOrder(user.id, { name, phone, address, note });
    redirect(`/checkout/success?code=${encodeURIComponent(order.order_code)}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    redirect("/checkout?error=failed");
  }
}
