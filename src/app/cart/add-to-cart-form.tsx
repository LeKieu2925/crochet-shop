"use client";

import { useActionState } from "react";
import { Button, NativeSelect, TextInput } from "@mantine/core";
import { addToCartAction } from "./actions";
import styles from "./add-to-cart-form.module.css";

export function AddToCartForm({ productId, stock, colors }: { productId: string; stock: number; colors: string[] }) {
  const [, action, pending] = useActionState(async (_state: null, formData: FormData) => {
    await addToCartAction(formData);
    return null;
  }, null);
  const soldOut = stock < 1;

  return (
    <form action={action} className={styles.form} aria-busy={pending}>
      <input type="hidden" name="productId" value={productId} />
      <div className={styles.fields} data-has-colors={colors.length > 0}>
        {colors.length ? (
          <NativeSelect name="color" label="Màu sắc" size="md" defaultValue="" disabled={soldOut}>
            <option value="">Chọn màu</option>
            {colors.map((color) => <option key={color} value={color}>{color}</option>)}
          </NativeSelect>
        ) : <input type="hidden" name="color" value="" />}
        <TextInput
          name="quantity" label="Số lượng" type="number" size="md" inputMode="numeric"
          min={1} max={Math.max(1, Math.min(stock, 99))} defaultValue={1} disabled={soldOut} required
        />
      </div>
      <Button
        className={styles.submit}
        type="submit" size="md" fullWidth disabled={soldOut} loading={pending}
        leftSection={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 8H6" />
            <circle cx="10" cy="20" r="1" />
            <circle cx="18" cy="20" r="1" />
          </svg>
        }
      >
        {pending ? "Đang thêm…" : soldOut ? "Hết hàng" : "Thêm vào giỏ hàng"}
      </Button>
    </form>
  );
}
