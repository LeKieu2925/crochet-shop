"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { addCartItem, removeCartItem, setCartQuantity } from "@/services/cart-order.service";

export async function addToCartAction(formData: FormData) {
  const { user } = await requireSignedInUser();
  const productId = String(formData.get("productId") ?? "");
  const color = String(formData.get("color") ?? "").trim();
  const quantity = Number(formData.get("quantity"));
  if (!isUuid(productId) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99 || color.length > 50) redirect("/cart?error=invalid");
  try {
    await addCartItem(user.id, productId, quantity, color);
    revalidatePath("/cart");
  } catch {
    redirect("/cart?error=add");
  }
  redirect("/cart?added=1");
}

export async function updateCartAction(formData: FormData) {
  const { user } = await requireSignedInUser();
  const id = String(formData.get("itemId") ?? "");
  const quantity = Number(formData.get("quantity"));
  if (!isUuid(id) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) redirect("/cart?error=invalid");
  try {
    await setCartQuantity(user.id, id, quantity);
    revalidatePath("/cart");
  } catch {
    redirect("/cart?error=update");
  }
  redirect("/cart?updated=1");
}

export async function removeCartAction(formData: FormData) {
  const { user } = await requireSignedInUser();
  const id = String(formData.get("itemId") ?? "");
  if (!isUuid(id)) redirect("/cart?error=invalid");
  try {
    await removeCartItem(user.id, id);
    revalidatePath("/cart");
  } catch {
    redirect("/cart?error=remove");
  }
  redirect("/cart?removed=1");
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
