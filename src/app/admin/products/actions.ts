"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { deactivateProduct, saveProduct } from "@/services/product.service";
import type { AccountActionState } from "@/types/account";
import type { ProductAttributeOptionType } from "@/types/catalog";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function createProductAttributeOptionAction(formData: FormData) {
  await requireAdmin();
  const optionType = text(formData, "option_type") as ProductAttributeOptionType;
  const name = text(formData, "name");
  const hexInput = text(formData, "hex_code").toUpperCase();

  if (optionType !== "COLOR" && optionType !== "MATERIAL") {
    return { error: "Loại lựa chọn không hợp lệ." };
  }
  if (!name || name.length > 80 || name.includes(",") || (optionType === "COLOR" && name.length > 50)) {
    return { error: "Tên lựa chọn không hợp lệ; tên màu tối đa 50 ký tự, chất liệu tối đa 80 ký tự và không chứa dấu phẩy." };
  }
  if (optionType === "COLOR" && !/^#[0-9A-F]{6}$/.test(hexInput)) {
    return { error: "Màu sắc cần mã HEX đúng định dạng, ví dụ #E7A1B1." };
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("product_attribute_options").insert({
      option_type: optionType,
      name,
      hex_code: optionType === "COLOR" ? hexInput : null,
    }).select("id, option_type, name, hex_code, sort_order, is_active, created_at").single();

    if (error || !data) {
      if (error?.code === "23505") return { error: "Tên lựa chọn này đã tồn tại." };
      console.error("Admin product attribute option insert failed:", error?.message);
      return { error: "Không lưu được lựa chọn. Kiểm tra cấu hình Supabase và thử lại." };
    }

    revalidatePath("/admin/products");
    revalidatePath("/admin/products/new");
    return { option: data };
  } catch (error) {
    console.error("Admin product attribute option request failed:", error);
    return { error: "Không thể kết nối Supabase để lưu lựa chọn." };
  }
}

export async function saveProductAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  await requireAdmin();

  const id = text(formData, "id") || null;
  const name = text(formData, "name");
  const slug = makeSlug(text(formData, "slug") || name);
  const categoryId = text(formData, "category_id");
  const description = text(formData, "description");
  const priceText = text(formData, "price");
  const originalPriceText = text(formData, "original_price");
  const stockText = text(formData, "stock");
  const material = text(formData, "material");
  const colors = text(formData, "colors").split(",").map((item) => item.trim()).filter(Boolean);
  const images = text(formData, "images").split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  const price = Number(priceText);
  const originalPrice = originalPriceText ? Number(originalPriceText) : null;
  const stock = Number(stockText);

  if (id && !isUuid(id)) return { kind: "error", message: "Mã sản phẩm không hợp lệ." };
  if (!name || name.length > 200) return { kind: "error", message: "Tên sản phẩm là bắt buộc, tối đa 200 ký tự." };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 220) return { kind: "error", message: "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang." };
  if (!isUuid(categoryId)) return { kind: "error", message: "Vui lòng chọn danh mục hợp lệ." };
  if (!priceText || !Number.isFinite(price) || price < 0 || price > 9_999_999_999.99 || decimalPlaces(price) > 2) return { kind: "error", message: "Giá bán phải từ 0 đến 9.999.999.999,99 và tối đa 2 chữ số thập phân." };
  if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice < price || originalPrice > 9_999_999_999.99 || decimalPlaces(originalPrice) > 2)) return { kind: "error", message: "Giá gốc phải lớn hơn hoặc bằng giá bán và tối đa 2 chữ số thập phân." };
  if (!stockText || !Number.isSafeInteger(stock) || stock < 0 || stock > 2_147_483_647) return { kind: "error", message: "Tồn kho phải là số nguyên không âm." };
  if (material.length > 100 || colors.length > 30 || colors.some((color) => color.length > 50)) return { kind: "error", message: "Thông tin chất liệu hoặc màu sắc quá dài." };
  if (description.length > 20_000 || images.length > 20 || images.some((url) => !isHttpUrl(url))) return { kind: "error", message: "Mô tả hoặc danh sách ảnh không hợp lệ (tối đa 20 URL http/https)." };

  try {
    const admin = createAdminClient();
    const { data: category } = await admin.from("categories").select("id, is_active").eq("id", categoryId).maybeSingle();
    if (!category) return { kind: "error", message: "Danh mục không tồn tại hoặc đã ngừng hoạt động." };
    if (!category.is_active && formData.get("is_active") === "on") {
      return { kind: "error", message: "Sản phẩm đang hiển thị phải thuộc danh mục đang hoạt động." };
    }
  } catch {
    return { kind: "error", message: "Chưa cấu hình khóa Supabase bí mật phía server." };
  }

  const result = await saveProduct(id, {
    category_id: categoryId,
    name,
    slug,
    description: description || null,
    price,
    original_price: originalPrice,
    colors,
    images,
    stock,
    material: material || null,
    is_featured: formData.get("is_featured") === "on",
    is_new: formData.get("is_new") === "on",
    is_active: formData.get("is_active") === "on",
  });

  if (result.error) return { kind: "error", message: result.error };
  revalidatePath("/products");
  revalidatePath(`/products/${slug}`);
  revalidatePath("/admin/products");
  revalidatePath("/");
  return { kind: "success", message: id ? "Đã cập nhật sản phẩm." : "Đã thêm sản phẩm." };
}

export async function deactivateProductAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  await requireAdmin();
  const id = text(formData, "id");
  if (!isUuid(id)) return { kind: "error", message: "Mã sản phẩm không hợp lệ." };

  const result = await deactivateProduct(id);
  if (result.error) return { kind: "error", message: result.error };
  revalidatePath("/products");
  revalidatePath("/admin/products");
  revalidatePath("/");
  return { kind: "success", message: "Đã ẩn sản phẩm; dữ liệu và ảnh vẫn được giữ lại." };
}

function makeSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function decimalPlaces(value: number) {
  return (String(value).split(".")[1] ?? "").length;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}
