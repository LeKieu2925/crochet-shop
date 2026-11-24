import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.types";

export type CartLine = Database["public"]["Tables"]["cart_items"]["Row"] & {
  product: Pick<Database["public"]["Tables"]["products"]["Row"], "id" | "name" | "price" | "stock" | "is_active" | "images"> | null;
};

export async function loadCart(userId: string) {
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("cart_items").select("id, user_id, product_id, color, quantity, created_at, updated_at").eq("user_id", userId);
  if (error) throw new Error("Không thể tải giỏ hàng.");
  const ids = [...new Set((rows ?? []).map((row) => row.product_id))];
  const { data: products, error: productError } = ids.length
    ? await supabase.from("products").select("id, name, price, stock, is_active, images").in("id", ids)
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

export async function placeCodOrder(userId: string, recipient: { name: string; phone: string; address: string; note: string }) {
  const admin = createAdminClient();
  const { data: cart, error: cartError } = await admin.from("cart_items").select("id, product_id, color, quantity").eq("user_id", userId);
  if (cartError || !cart?.length) throw new Error("Giỏ hàng đang trống hoặc không thể tải.");
  if (cart.some((line) => !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 99)) throw new Error("Số lượng sản phẩm không hợp lệ.");
  const { data: products, error: productsError } = await admin.from("products").select("id, name, price, stock, images, is_active").in("id", [...new Set(cart.map((line) => line.product_id))]);
  if (productsError || !products) throw new Error("Không thể xác minh sản phẩm và tồn kho.");
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines = cart.map((item) => {
    const product = byId.get(item.product_id);
    if (!product?.is_active || !Number.isSafeInteger(product.stock) || item.quantity > product.stock) throw new Error(`Sản phẩm ${product?.name ?? "trong giỏ"} đã hết hàng hoặc không đủ tồn kho.`);
    const price = Number(product.price);
    if (!Number.isFinite(price) || price < 0) throw new Error("Giá sản phẩm không hợp lệ.");
    return { item, product, price, subtotal: Math.round(price * 100) * item.quantity };
  });
  const reservedQuantities = new Map<string, number>();
  for (const { item, product } of lines) reservedQuantities.set(product.id, (reservedQuantities.get(product.id) ?? 0) + item.quantity);
  for (const product of products) {
    if ((reservedQuantities.get(product.id) ?? 0) > product.stock) throw new Error(`Sản phẩm ${product.name} đã hết hàng hoặc không đủ tồn kho.`);
  }
  const subtotalCents = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const subtotal = subtotalCents / 100;
  const orderCode = `CS${Date.now().toString(36).toUpperCase()}${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const { data: order, error: orderError } = await admin.from("orders").insert({
    user_id: userId, order_code: orderCode, recipient_name: recipient.name, recipient_phone: recipient.phone,
    shipping_address: recipient.address, note: recipient.note || null, subtotal, discount_amount: 0,
    shipping_fee: 0, total_amount: subtotal, payment_method: "COD", payment_status: "UNPAID", status: "PENDING",
  }).select("id, order_code").single();
  if (orderError || !order) throw new Error("Không thể tạo đơn hàng. Giỏ hàng vẫn được giữ nguyên.");

  const orderItems = lines.map(({ item, product, price, subtotal: cents }) => ({
    order_id: order.id, product_id: product.id, product_name_snapshot: product.name,
    product_image_snapshot: firstImage(product.images), color: item.color, unit_price: price,
    quantity: item.quantity, subtotal: cents / 100,
  }));
  const { error: itemsError } = await admin.from("order_items").insert(orderItems);
  if (itemsError) {
    const { error: cleanupError } = await admin.from("orders").delete().eq("id", order.id);
    if (cleanupError) console.error("Failed to roll back incomplete order:", order.id, cleanupError.message);
    throw new Error("Không thể lưu chi tiết đơn hàng. Giỏ hàng vẫn được giữ nguyên; hãy thử lại.");
  }

  const reserved: Array<{ id: string; oldStock: number; quantity: number }> = [];
  for (const [productId, quantity] of reservedQuantities) {
    const product = byId.get(productId)!;
    const { data: changed, error: stockError } = await admin.from("products").update({ stock: product.stock - quantity }).eq("id", product.id).eq("stock", product.stock).select("id").maybeSingle();
    if (stockError || !changed) {
      for (const row of reserved.reverse()) await admin.from("products").update({ stock: row.oldStock }).eq("id", row.id).eq("stock", row.oldStock - row.quantity);
      const { error: cleanupError } = await admin.from("orders").delete().eq("id", order.id);
      if (cleanupError) console.error("Failed to roll back order after stock conflict:", order.id, cleanupError.message);
      throw new Error("Tồn kho vừa thay đổi. Chưa đặt được hàng; giỏ hàng vẫn được giữ nguyên.");
    }
    reserved.push({ id: product.id, oldStock: product.stock, quantity });
  }
  const { error: clearError } = await admin.from("cart_items").delete().eq("user_id", userId);
  if (clearError) console.error("Order created but cart cleanup failed:", order.id, clearError.message);
  return order;
}

function firstImage(value: Database["public"]["Tables"]["products"]["Row"]["images"]) {
  if (!Array.isArray(value)) return null;
  const image = value.find((entry) => typeof entry === "string" || (entry !== null && typeof entry === "object" && !Array.isArray(entry) && typeof entry.url === "string"));
  if (typeof image === "string") return image;
  if (image && typeof image === "object" && !Array.isArray(image) && typeof image.url === "string") return image.url;
  return null;
}
