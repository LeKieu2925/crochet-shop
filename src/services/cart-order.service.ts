import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.types";

export type CartLine = Database["public"]["Tables"]["cart_items"]["Row"] & {
  product: Pick<Database["public"]["Tables"]["products"]["Row"], "id" | "name" | "price" | "stock" | "is_active" | "images" | "category_id"> | null;
};

export async function loadCart(userId: string) {
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("cart_items").select("id, user_id, product_id, color, quantity, created_at, updated_at").eq("user_id", userId);
  if (error) throw new Error("Không thể tải giỏ hàng.");
  const ids = [...new Set((rows ?? []).map((row) => row.product_id))];
  const { data: products, error: productError } = ids.length
    ? await supabase.from("products").select("id, name, price, stock, is_active, images, category_id").in("id", ids)
    : { data: [], error: null };
  if (productError) throw new Error("Không thể tải thông tin sản phẩm trong giỏ.");
  const byId = new Map((products ?? []).map((product) => [product.id, product]));
  return (rows ?? []).map((row) => ({ ...row, product: byId.get(row.product_id) ?? null })) as CartLine[];
}

export async function addCartItem(userId: string, productId: string, quantity: number, color: string) {
  const supabase = await createClient();
  const { data: product, error } = await supabase.from("products").select("id, stock, is_active").eq("id", productId).maybeSingle();
  if (error || !product || !product.is_active) throw new Error("Sản phẩm không còn khả dụng.");
  const { data: existing } = await supabase.from("cart_items").select("id, quantity").eq("user_id", userId).eq("product_id", productId).eq("color", color).maybeSingle();
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (nextQuantity > product.stock) throw new Error("Số lượng vượt quá tồn kho hiện tại.");
  const result = existing
    ? await supabase.from("cart_items").update({ quantity: nextQuantity }).eq("id", existing.id).eq("user_id", userId)
    : await supabase.from("cart_items").insert({ user_id: userId, product_id: productId, quantity, color });
  if (result.error) throw new Error("Không thể thêm sản phẩm vào giỏ hàng.");
}

export async function setCartQuantity(userId: string, itemId: string, quantity: number) {
  const supabase = await createClient();
  const { data: item, error } = await supabase.from("cart_items").select("id, product_id").eq("id", itemId).eq("user_id", userId).maybeSingle();
  if (error || !item) throw new Error("Sản phẩm không có trong giỏ hàng.");
  const { data: product } = await supabase.from("products").select("stock, is_active").eq("id", item.product_id).maybeSingle();
  if (!product?.is_active || quantity > product.stock) throw new Error("Số lượng vượt quá tồn kho hiện tại.");
  const { error: updateError } = await supabase.from("cart_items").update({ quantity }).eq("id", itemId).eq("user_id", userId);
  if (updateError) throw new Error("Không thể cập nhật số lượng.");
}

export async function removeCartItem(userId: string, itemId: string) {
  const { error } = await (await createClient()).from("cart_items").delete().eq("id", itemId).eq("user_id", userId);
  if (error) throw new Error("Không thể xóa sản phẩm khỏi giỏ hàng.");
}

export async function placeCodOrder(userId: string, recipient: { name: string; phone: string; address: string; note: string }, couponCode = "") {
  const admin = createAdminClient();
  const orderCode = `CS${Date.now().toString(36).toUpperCase()}${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const { data, error } = await admin.rpc("place_cod_order_with_coupon", {
    p_user_id: userId, p_order_code: orderCode, p_recipient_name: recipient.name,
    p_recipient_phone: recipient.phone, p_shipping_address: recipient.address,
    p_note: recipient.note || null, p_coupon_code: couponCode || null,
  });
  if (error) {
    const message = error.message;
    if (message.includes("COUPON_")) throw new Error(`COUPON:${message.split(" ")[0]}`);
    if (message.includes("INVENTORY_CHANGED") || message.includes("CART_PRODUCT_UNAVAILABLE")) throw new Error("INVENTORY_CHANGED");
    if (message.includes("CART_EMPTY")) throw new Error("CART_EMPTY");
    console.error("Atomic COD order creation failed:", error.message);
    throw new Error("ORDER_FAILED");
  }
  const order = data?.[0];
  if (!order) throw new Error("ORDER_FAILED");
  return { id: order.order_id, order_code: order.order_code };
}
