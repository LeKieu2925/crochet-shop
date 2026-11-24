"use client";

import { useActionState, useState } from "react";
import { Alert, Button, Checkbox, Group, Stack, TextInput, Textarea } from "@mantine/core";
import { deactivateProductAction, saveProductAction } from "@/app/admin/products/actions";
import type { Category, Product } from "@/types/catalog";
import { getProductImageUrls } from "@/lib/products/images";
import type { AccountActionState } from "@/types/account";

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveProductAction, null);
  const [images, setImages] = useState(getProductImageUrls(product?.images ?? []).join("\n"));
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  async function uploadImage(file?: File) {
    if (!file) return;
    setUploadMessage("");
    setUploading(true);
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/product-images", { method: "POST", body: data });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "Không thể tải ảnh lên.");
      setImages((current) => [current.trim(), result.url].filter(Boolean).join("\n"));
      setUploadMessage("Đã tải ảnh lên R2. Lưu sản phẩm để ghi URL vào CSDL.");
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "Không thể tải ảnh lên R2.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={action} onSubmit={(event) => { if (!window.confirm("Ẩn sản phẩm này? Sản phẩm và ảnh sẽ được giữ lại trong dữ liệu.")) event.preventDefault(); }}>
      <Stack gap="sm">
        <input type="hidden" name="id" value={product?.id ?? ""} />
        {state ? <Alert color={state.kind === "error" ? "red" : "green"} role="status">{state.message}</Alert> : null}
        <TextInput name="name" label="Tên sản phẩm" defaultValue={product?.name ?? ""} maxLength={200} required />
        <TextInput name="slug" label="Slug (để trống để tạo từ tên)" defaultValue={product?.slug ?? ""} maxLength={220} />
        <label>Danh mục<select name="category_id" defaultValue={product?.category_id ?? ""} required><option value="" disabled>Chọn danh mục</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <Group grow>
          <TextInput name="price" label="Giá bán (VND)" type="number" min="0" step="0.01" defaultValue={product?.price ?? ""} required />
          <TextInput name="original_price" label="Giá gốc (tùy chọn)" type="number" min="0" step="0.01" defaultValue={product?.original_price ?? ""} />
          <TextInput name="stock" label="Tồn kho" type="number" min="0" step="1" defaultValue={product?.stock ?? 0} required />
        </Group>
        <TextInput name="material" label="Chất liệu" maxLength={100} defaultValue={product?.material ?? ""} />
        <TextInput name="colors" label="Màu sắc (phân cách bằng dấu phẩy)" maxLength={1600} defaultValue={Array.isArray(product?.colors) ? product.colors.filter((item): item is string => typeof item === "string").join(", ") : ""} />
        <Textarea name="description" label="Mô tả" autosize minRows={3} maxRows={8} maxLength={20000} defaultValue={product?.description ?? ""} />
        <Textarea name="images" label="URL hình ảnh (mỗi dòng một URL)" autosize minRows={2} maxRows={8} value={images} onChange={(event) => setImages(event.currentTarget.value)} />
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Tải ảnh lên Cloudflare R2" onChange={(event) => void uploadImage(event.currentTarget.files?.[0])} disabled={uploading} />
        {uploadMessage ? <Alert color={uploadMessage.startsWith("Đã tải") ? "green" : "yellow"}>{uploadMessage}</Alert> : null}
        <Checkbox name="is_featured" label="Sản phẩm nổi bật" defaultChecked={product?.is_featured ?? false} />
        <Checkbox name="is_new" label="Sản phẩm mới" defaultChecked={product?.is_new ?? false} />
        <Checkbox name="is_active" label="Đang hiển thị" defaultChecked={product?.is_active ?? true} />
        <Button type="submit" loading={pending || uploading}>{product ? "Lưu thay đổi" : "Thêm sản phẩm"}</Button>
      </Stack>
    </form>
  );
}

export function ProductActionFeedback({ state }: { state: AccountActionState }) {
  return state ? <Alert color={state.kind === "error" ? "red" : "green"}>{state.message}</Alert> : null;
}

export function ProductDeactivateForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(deactivateProductAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" color="red" variant="light" loading={pending}>Ẩn sản phẩm</Button>
      <ProductActionFeedback state={state} />
    </form>
  );
}
