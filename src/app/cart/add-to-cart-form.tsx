"use client";

import { useActionState } from "react";
import { addToCartAction } from "./actions";

export function AddToCartForm({ productId, stock, colors }: { productId: string; stock: number; colors: string[] }) {
  const [message, action, pending] = useActionState(async (_state: string, formData: FormData) => {
    await addToCartAction(formData);
    return "";
  }, "");
  return <form action={action} style={{ display: "grid", gap: ".75rem", marginTop: "1rem", maxWidth: "20rem" }}>
    <input type="hidden" name="productId" value={productId} />
    {colors.length ? <label>Màu sắc <select name="color" defaultValue=""><option value="">Chọn màu</option>{colors.map((color) => <option key={color} value={color}>{color}</option>)}</select></label> : <input type="hidden" name="color" value="" />}
    <label>Số lượng <input name="quantity" type="number" min="1" max={Math.min(stock, 99)} defaultValue="1" required /></label>
    <button type="submit" disabled={stock < 1 || pending}>{pending ? "Đang thêm…" : stock > 0 ? "Thêm vào giỏ hàng" : "Hết hàng"}</button>
    {message ? <span role="alert">{message}</span> : null}
  </form>;
}
