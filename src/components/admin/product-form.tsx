"use client";

import { useActionState, useState } from "react";
import { Alert, Button, Checkbox, Group, Stack, TextInput, Textarea } from "@mantine/core";
import { createProductAttributeOptionAction, deactivateProductAction, saveProductAction } from "@/app/admin/products/actions";
import type { Category, Product, ProductAttributeOption, ProductAttributeOptionType } from "@/types/catalog";
import { getProductImageUrls } from "@/lib/products/images";
import type { AccountActionState } from "@/types/account";
import styles from "./product-form.module.css";

function toggleChoice(value: string, choice: string) {
  const choices = value.split(",").map((item) => item.trim()).filter(Boolean);
  const existing = choices.find((item) => item.toLocaleLowerCase() === choice.toLocaleLowerCase());
  return existing
    ? choices.filter((item) => item !== existing).join(", ")
    : [...choices, choice].join(", ");
}

function productColorValues(product: Product | undefined, options: ProductAttributeOption[]) {
  if (!Array.isArray(product?.colors)) return "";
  return product.colors.filter((item): item is string => typeof item === "string").map((value) =>
    options.find((option) => option.option_type === "COLOR" && option.hex_code?.toLowerCase() === value.toLowerCase())?.name ?? value,
  ).join(", ");
}

export function ProductForm({ product, categories, options = [] }: { product?: Product; categories: Category[]; options?: ProductAttributeOption[] }) {
  const [state, action, pending] = useActionState(saveProductAction, null);
  const [images, setImages] = useState(getProductImageUrls(product?.images ?? []).join("\n"));
  const [colors, setColors] = useState(productColorValues(product, options));
  const [material, setMaterial] = useState(product?.material ?? "");
  const [quickOptions, setQuickOptions] = useState(options);
  const [addingType, setAddingType] = useState<ProductAttributeOptionType | null>(null);
  const [optionName, setOptionName] = useState("");
  const [optionHex, setOptionHex] = useState("#");
  const [optionError, setOptionError] = useState("");
  const [savingOption, setSavingOption] = useState(false);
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
      setUploadMessage("Đã tải ảnh lên Supabase Storage. Lưu sản phẩm để ghi URL vào CSDL.");
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "Không thể tải ảnh lên Supabase Storage.");
    } finally {
      setUploading(false);
    }
  }

  async function addQuickOption(type: ProductAttributeOptionType) {
    setOptionError("");
    setSavingOption(true);
    const data = new FormData();
    data.set("option_type", type);
    data.set("name", optionName);
    data.set("hex_code", type === "COLOR" ? optionHex : "");
    try {
      const result = await createProductAttributeOptionAction(data);
      if (result.error || !result.option) {
        setOptionError(result.error ?? "Không lưu được lựa chọn.");
        return;
      }
      setQuickOptions((current) => [...current, result.option!].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "vi")));
      if (type === "COLOR") setColors((current) => toggleChoice(current, result.option!.name));
      else setMaterial((current) => toggleChoice(current, result.option!.name));
      setOptionName("");
      setOptionHex("#");
      setAddingType(null);
    } catch {
      setOptionError("Không thể lưu lựa chọn lúc này. Hãy thử lại.");
    } finally {
      setSavingOption(false);
    }
  }

  const colorOptions = quickOptions.filter((option) => option.option_type === "COLOR" && option.is_active);
  const materialOptions = quickOptions.filter((option) => option.option_type === "MATERIAL" && option.is_active);

  return (
    <form action={action}>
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
        <section className={styles.quickField} aria-labelledby="product-colors-label">
          <div className={styles.quickHeading}>
            <div><strong id="product-colors-label">Màu sắc</strong><span>Chọn màu đã lưu hoặc nhập giá trị riêng.</span></div>
      <Button type="button" size="xs" variant="light" aria-label="Thêm màu sắc mới" onClick={() => { setAddingType(addingType === "COLOR" ? null : "COLOR"); setOptionName(""); setOptionHex("#"); setOptionError(""); }}>+ Thêm màu</Button>
          </div>
          <div className={styles.swatches}>
            {colorOptions.map(({ id, name, hex_code: hex }) => {
              const selected = colors.split(",").map((item) => item.trim()).includes(name);
              return <button
                key={id}
                type="button"
                className={`${styles.swatchChoice} ${selected ? styles.swatchSelected : ""}`}
                aria-label={`${name} ${hex ?? ""}${selected ? ", đã chọn" : ""}`}
                aria-pressed={selected}
                onClick={() => setColors((current) => toggleChoice(current, name))}
              >
                <span className={styles.swatch} style={{ backgroundColor: hex ?? "#FFFFFF" }} />
                <span className={styles.colorName}>{name}</span>
                <span className={styles.hex}>{hex}</span>
              </button>;
            })}
          </div>
          {addingType === "COLOR" ? <div className={styles.optionCreator}>
            <TextInput label="Tên màu" placeholder="Ví dụ: Hồng pastel" maxLength={80} value={optionName} onChange={(event) => setOptionName(event.currentTarget.value)} />
            <TextInput label="Mã màu HEX" placeholder="#E7A1B1" maxLength={7} value={optionHex} onChange={(event) => setOptionHex(event.currentTarget.value)} />
            <div className={styles.creatorActions}><Button type="button" size="xs" loading={savingOption} onClick={() => void addQuickOption("COLOR")}>Lưu và chọn màu</Button><Button type="button" size="xs" variant="subtle" onClick={() => setAddingType(null)}>Hủy</Button></div>
          </div> : null}
          <TextInput name="colors" aria-label="Màu sắc sản phẩm" placeholder="Chọn màu hoặc nhập tên màu, phân cách bằng dấu phẩy" maxLength={1600} value={colors} onChange={(event) => setColors(event.currentTarget.value)} />
        </section>
        <section className={styles.quickField} aria-labelledby="product-material-label">
          <div className={styles.quickHeading}>
            <div><strong id="product-material-label">Chất liệu</strong><span>Chọn chất liệu đã lưu hoặc nhập mô tả riêng.</span></div>
      <Button type="button" size="xs" variant="light" aria-label="Thêm chất liệu mới" onClick={() => { setAddingType(addingType === "MATERIAL" ? null : "MATERIAL"); setOptionName(""); setOptionError(""); }}>+ Thêm chất liệu</Button>
          </div>
          <div className={styles.materialChoices}>
            {materialOptions.map(({ id, name }) => {
              const selected = material.split(",").map((item) => item.trim().toLocaleLowerCase()).includes(name.toLocaleLowerCase());
              return <button key={id} type="button" className={`${styles.materialChoice} ${selected ? styles.materialSelected : ""}`} aria-pressed={selected} onClick={() => setMaterial((current) => toggleChoice(current, name))}>{name}</button>;
            })}
          </div>
          {addingType === "MATERIAL" ? <div className={styles.optionCreator}>
            <TextInput label="Tên chất liệu" placeholder="Ví dụ: Cotton hữu cơ" maxLength={80} value={optionName} onChange={(event) => setOptionName(event.currentTarget.value)} />
            <div className={styles.creatorActions}><Button type="button" size="xs" loading={savingOption} onClick={() => void addQuickOption("MATERIAL")}>Lưu và chọn chất liệu</Button><Button type="button" size="xs" variant="subtle" onClick={() => setAddingType(null)}>Hủy</Button></div>
          </div> : null}
          <TextInput name="material" aria-label="Chất liệu sản phẩm" placeholder="Ví dụ: cotton hữu cơ" maxLength={100} value={material} onChange={(event) => setMaterial(event.currentTarget.value)} />
        </section>
        {optionError ? <Alert color="red" role="alert">{optionError}</Alert> : null}
        <Textarea name="description" label="Mô tả" autosize minRows={3} maxRows={8} maxLength={20000} defaultValue={product?.description ?? ""} />
        <Textarea name="images" label="URL hình ảnh (mỗi dòng một URL)" autosize minRows={2} maxRows={8} value={images} onChange={(event) => setImages(event.currentTarget.value)} />
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" aria-label="Tải ảnh lên Supabase Storage" onChange={(event) => void uploadImage(event.currentTarget.files?.[0])} disabled={uploading} />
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
      <Button
        type="submit"
        color="red"
        variant="light"
        loading={pending}
        onClick={(event) => {
          if (!window.confirm("Ẩn sản phẩm này? Sản phẩm và ảnh sẽ được giữ lại trong dữ liệu.")) {
            event.preventDefault();
          }
        }}
      >Ẩn sản phẩm</Button>
      <ProductActionFeedback state={state} />
    </form>
  );
}
