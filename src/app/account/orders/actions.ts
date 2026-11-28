"use server";

import { revalidatePath } from "next/cache";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { changeCustomerOrderStatus, isOrderId } from "@/services/order.service";
import type { AccountActionState } from "@/types/account";

export async function updateCustomerOrderAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  const id = form.get("id");
  const status = form.get("status");
  const reasonField = form.get("reason");
  if (typeof id !== "string" || !isOrderId(id) ||
    (status !== "CANCELLED" && status !== "COMPLETED" && status !== "RETURN_REQUESTED")) {
    return { kind: "error", message: "Thao tác với đơn hàng không hợp lệ." };
  }

  const path = `/account/orders/${id}`;
  const { user } = await requireSignedInUser(path);
  const reason = typeof reasonField === "string" ? reasonField.trim() : "";
  if (status === "RETURN_REQUESTED" && (!reason || reason.length > 500)) {
    return { kind: "error", message: "Hãy nhập lý do trả hàng, tối đa 500 ký tự." };
  }

  try {
    const error = await changeCustomerOrderStatus(id, status, user.id, status === "RETURN_REQUESTED" ? reason : null);
    if (error) return { kind: "error", message: error };
  } catch {
    return { kind: "error", message: "Không thể cập nhật đơn hàng lúc này. Hãy thử lại." };
  }

  revalidatePath(path);
  revalidatePath("/account");
  revalidatePath("/account/orders");
  revalidatePath("/admin", "layout");
  if (status === "CANCELLED") {
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/products/[slug]", "page");
  }
  return null;
}
