import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export type CouponPreview = {
  code: string;
  name: string;
  subtotal: number;
  eligibleSubtotal: number;
  discountAmount: number;
  totalAmount: number;
};

const cents = (amount: number) => Math.round(amount * 100);

export type PublicPromotion = Pick<Database["public"]["Tables"]["promotions"]["Row"], "code" | "name" | "description" | "discount_type" | "discount_value" | "minimum_order_amount" | "maximum_discount_amount" | "starts_at" | "ends_at" | "application_scope">;

export async function getCurrentPublicPromotions(): Promise<PublicPromotion[] | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("promotions")
      .select("code, name, description, discount_type, discount_value, minimum_order_amount, maximum_discount_amount, starts_at, ends_at, application_scope")
      .eq("is_active", true).lte("starts_at", new Date().toISOString()).gt("ends_at", new Date().toISOString())
      .order("ends_at", { ascending: true }).limit(3);
    if (error) { console.error("Current public promotions query failed:", error.message); return null; }
    return data ?? [];
  } catch (error) { console.error("Current public promotions query unavailable:", error); return null; }
}

/** Tính bản xem trước từ dữ liệu CSDL. Đơn hàng sẽ tính và kiểm tra lại trong RPC giao dịch. */
export async function previewCouponForCart(userId: string, rawCode: string): Promise<CouponPreview> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,40}$/.test(code)) throw new Error("COUPON_INVALID");
  const db = createAdminClient();
  const [{ data: promotion, error: promotionError }, { data: cart, error: cartError }] = await Promise.all([
    db.from("promotions").select("id, code, name, discount_type, discount_value, minimum_order_amount, maximum_discount_amount, usage_limit, usage_count, per_customer_limit, application_scope, starts_at, ends_at, is_active").ilike("code", code).maybeSingle(),
    db.from("cart_items").select("id, product_id, quantity").eq("user_id", userId),
  ]);
  if (promotionError || cartError) throw new Error("COUPON_SERVICE_UNAVAILABLE");
  if (!promotion) throw new Error("COUPON_INVALID");
  const now = Date.now();
  if (!promotion.is_active) throw new Error("COUPON_DISABLED");
  if (new Date(promotion.starts_at).getTime() > now) throw new Error("COUPON_NOT_STARTED");
  if (new Date(promotion.ends_at).getTime() <= now) throw new Error("COUPON_EXPIRED");
  if (promotion.usage_limit !== null && promotion.usage_count >= promotion.usage_limit) throw new Error("COUPON_USAGE_LIMIT");
  if (!cart?.length) throw new Error("CART_EMPTY");
  if (cart.some((line) => !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 99)) throw new Error("CART_LINE_INVALID");

  const productIds = [...new Set(cart.map((line) => line.product_id))];
  const [{ data: products, error: productsError }, { count: customerUses, error: usageError }] = await Promise.all([
    db.from("products").select("id, category_id, price, stock, is_active").in("id", productIds),
    db.from("coupon_usages").select("id", { count: "exact", head: true }).eq("promotion_id", promotion.id).eq("user_id", userId),
  ]);
  if (productsError || usageError) throw new Error("COUPON_SERVICE_UNAVAILABLE");
  if (promotion.per_customer_limit !== null && (customerUses ?? 0) >= promotion.per_customer_limit) throw new Error("COUPON_CUSTOMER_LIMIT");
  const productById = new Map((products ?? []).map((product) => [product.id, product]));
  const productSubtotalCents = new Map<string, number>();
  const quantityByProduct = new Map<string, number>();
  let subtotalCents = 0;
  for (const line of cart) {
    const product = productById.get(line.product_id);
    if (!product?.is_active) throw new Error("CART_PRODUCT_UNAVAILABLE");
    const price = Number(product.price);
    if (!Number.isFinite(price) || price < 0) throw new Error("CART_PRODUCT_UNAVAILABLE");
    const lineCents = cents(price) * line.quantity;
    subtotalCents += lineCents;
    productSubtotalCents.set(product.id, (productSubtotalCents.get(product.id) ?? 0) + lineCents);
    quantityByProduct.set(product.id, (quantityByProduct.get(product.id) ?? 0) + line.quantity);
  }
  for (const [productId, quantity] of quantityByProduct) if (quantity > (productById.get(productId)?.stock ?? 0)) throw new Error("CART_PRODUCT_UNAVAILABLE");

  let eligibleIds = productIds;
  if (promotion.application_scope === "CATEGORIES") {
    const { data: categories, error } = await db.from("promotion_categories").select("category_id").eq("promotion_id", promotion.id);
    if (error) throw new Error("COUPON_SERVICE_UNAVAILABLE");
    const categoryIds = new Set((categories ?? []).map((row) => row.category_id));
    eligibleIds = (products ?? []).filter((product) => categoryIds.has(product.category_id)).map((product) => product.id);
  } else if (promotion.application_scope === "PRODUCTS") {
    const { data: scoped, error } = await db.from("promotion_products").select("product_id").eq("promotion_id", promotion.id);
    if (error) throw new Error("COUPON_SERVICE_UNAVAILABLE");
    const scopeIds = new Set((scoped ?? []).map((row) => row.product_id));
    eligibleIds = productIds.filter((id) => scopeIds.has(id));
  }
  const eligibleCents = eligibleIds.reduce((sum, id) => sum + (productSubtotalCents.get(id) ?? 0), 0);
  if (eligibleCents <= 0) throw new Error("COUPON_NO_ELIGIBLE_ITEMS");
  if (eligibleCents < cents(Number(promotion.minimum_order_amount))) throw new Error("COUPON_MINIMUM_NOT_MET");
  let discountCents = promotion.discount_type === "PERCENTAGE"
    ? Math.round(eligibleCents * Number(promotion.discount_value) / 100)
    : cents(Number(promotion.discount_value));
  if (promotion.maximum_discount_amount !== null) discountCents = Math.min(discountCents, cents(Number(promotion.maximum_discount_amount)));
  discountCents = Math.min(discountCents, eligibleCents, subtotalCents);
  if (discountCents <= 0) throw new Error("COUPON_INVALID_DISCOUNT");
  return { code: promotion.code, name: promotion.name, subtotal: subtotalCents / 100, eligibleSubtotal: eligibleCents / 100, discountAmount: discountCents / 100, totalAmount: (subtotalCents - discountCents) / 100 };
}
