"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Group, Modal, MultiSelect, Pagination, Select, Table, Text, TextInput } from "@mantine/core";
import type { getAdminPromotionOptions, getAdminPromotions } from "@/services/admin.service";
import { saveCouponAction, setCouponActiveAction } from "@/app/admin/promotions/actions";
import styles from "@/app/admin/promotions/admin-promotions.module.css";

type CouponRow = Awaited<ReturnType<typeof getAdminPromotions>>["data"][number];
type Options = Awaited<ReturnType<typeof getAdminPromotionOptions>>;
type Scope = "ALL" | "CATEGORIES" | "PRODUCTS";
const statusLabels = { SCHEDULED: "Sắp diễn ra", ACTIVE: "Đang diễn ra", EXPIRED: "Đã hết hạn", DISABLED: "Đã vô hiệu hóa" } as const;
const statusColors = { SCHEDULED: "blue", ACTIVE: "green", EXPIRED: "gray", DISABLED: "red" } as const;
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export function AdminCouponManager({ result, options, filters }: { result: Awaited<ReturnType<typeof getAdminPromotions>>; options: Options; filters: { query: string; status: string; type: string; scope: string; sort: string } }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false), [editing, setEditing] = useState<CouponRow | null>(null);
  const categoryOptions = options.categories.map((item) => ({ value: item.id, label: `${item.name}${item.is_active ? "" : " · đã ẩn"}` }));
  const productOptions = options.products.map((item) => ({ value: item.id, label: `${item.name}${item.is_active ? "" : " · đã ẩn"}` }));
  function changePage(page: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key === "query" ? "q" : key, value);
    params.set("page", String(page)); router.push(`/admin/promotions?${params.toString()}`);
  }
  return <>
    <Group justify="space-between" mb="md"><Text size="sm" c="dimmed">{result.total} chương trình · Trang {result.page}/{result.pageCount}</Text><Button radius="md" onClick={() => setCreating(true)}>+ Tạo mã giảm giá</Button></Group>
    {result.data.length ? <div className={styles.tableWrap}><Table.ScrollContainer minWidth={1250}><Table striped highlightOnHover verticalSpacing="sm">
      <Table.Thead><Table.Tr><Table.Th>Chương trình / Mã</Table.Th><Table.Th>Loại giảm</Table.Th><Table.Th>Giá trị</Table.Th><Table.Th>Phạm vi</Table.Th><Table.Th>Lượt sử dụng</Table.Th><Table.Th>Giới hạn / khách</Table.Th><Table.Th>Thời gian</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Thao tác</Table.Th></Table.Tr></Table.Thead>
      <Table.Tbody>{result.data.map((coupon) => <Table.Tr key={coupon.id}>
        <Table.Td><Text fw={700}>{coupon.name}</Text><Text size="xs" c="dimmed">{coupon.code}</Text></Table.Td>
        <Table.Td>{coupon.discount_type === "PERCENTAGE" ? "Phần trăm" : "Số tiền cố định"}</Table.Td>
        <Table.Td>{coupon.discount_type === "PERCENTAGE" ? `${coupon.discount_value}%` : money.format(coupon.discount_value)}{coupon.maximum_discount_amount !== null ? <Text size="xs" c="dimmed">Tối đa {money.format(coupon.maximum_discount_amount)}</Text> : null}</Table.Td>
        <Table.Td>{scopeLabel(coupon.application_scope, coupon.categoryIds.length, coupon.productIds.length)}<Text size="xs" c="dimmed">Đơn tối thiểu {money.format(coupon.minimum_order_amount)}</Text></Table.Td>
        <Table.Td>{coupon.usage_count.toLocaleString("vi-VN")}{coupon.usage_limit === null ? " / ∞" : ` / ${coupon.usage_limit.toLocaleString("vi-VN")}`}</Table.Td>
        <Table.Td>{coupon.per_customer_limit ?? "Không giới hạn"}</Table.Td>
        <Table.Td><Text size="xs">{dateFormat.format(new Date(coupon.starts_at))}</Text><Text size="xs" c="dimmed">đến {dateFormat.format(new Date(coupon.ends_at))}</Text></Table.Td>
        <Table.Td><Badge color={statusColors[coupon.status]} variant="light">{statusLabels[coupon.status]}</Badge></Table.Td>
        <Table.Td><Group gap="xs" wrap="nowrap"><Button size="xs" variant="light" onClick={() => setEditing(coupon)}>Sửa</Button><CouponStatusForm coupon={coupon}/></Group></Table.Td>
      </Table.Tr>)}</Table.Tbody>
    </Table></Table.ScrollContainer></div> : <div className={styles.tableWrap}><Text ta="center" c="dimmed" py="xl">Không có chương trình khuyến mãi phù hợp.</Text></div>}
    {result.pageCount > 1 ? <Group justify="space-between" mt="md"><Text size="sm" c="dimmed">{result.total} chương trình</Text><Pagination total={result.pageCount} value={result.page} onChange={changePage}/></Group> : null}
    <Modal opened={creating} onClose={() => setCreating(false)} title="Tạo chương trình khuyến mãi" size="xl" centered radius="lg"><CouponEditor categories={categoryOptions} products={productOptions}/></Modal>
    <Modal opened={editing !== null} onClose={() => setEditing(null)} title={editing ? `Chỉnh sửa: ${editing.code}` : "Chỉnh sửa chương trình"} size="xl" centered radius="lg">{editing ? <CouponEditor key={editing.id} coupon={editing} categories={categoryOptions} products={productOptions}/> : null}</Modal>
  </>;
}

function CouponEditor({ coupon, categories, products }: { coupon?: CouponRow; categories: Array<{ value: string; label: string }>; products: Array<{ value: string; label: string }> }) {
  const [state, action, pending] = useActionState(saveCouponAction, null);
  const [scope, setScope] = useState<Scope>(coupon?.application_scope ?? "ALL");
  const [categoryIds, setCategoryIds] = useState(coupon?.categoryIds ?? []), [productIds, setProductIds] = useState(coupon?.productIds ?? []);
  const [active, setActive] = useState(coupon?.is_active ?? true);
  const [discountType, setDiscountType] = useState(coupon?.discount_type ?? "PERCENTAGE");
  return <form action={action} className={styles.editor}>
    <input type="hidden" name="id" value={coupon?.id ?? ""}/><input type="hidden" name="category_ids" value={JSON.stringify(scope === "CATEGORIES" ? categoryIds : [])}/><input type="hidden" name="product_ids" value={JSON.stringify(scope === "PRODUCTS" ? productIds : [])}/>
    <input type="hidden" name="application_scope" value={scope}/><input type="hidden" name="discount_type" value={discountType}/><input type="hidden" name="active" value={String(active)}/>
    <TextInput label="Mã giảm giá" name="code" defaultValue={coupon?.code ?? ""} maxLength={40} autoCapitalize="characters" required description="2–40 ký tự; hệ thống tự chuẩn hóa chữ in hoa."/>
    <TextInput label="Tên chương trình" name="name" defaultValue={coupon?.name ?? ""} maxLength={150} required/>
    <Select label="Loại giảm giá" data={[{ value: "PERCENTAGE", label: "Phần trăm" }, { value: "FIXED_AMOUNT", label: "Số tiền cố định" }]} value={discountType} onChange={(value) => setDiscountType(value === "FIXED_AMOUNT" ? "FIXED_AMOUNT" : "PERCENTAGE")}/>
    <TextInput label={discountType === "PERCENTAGE" ? "Phần trăm giảm" : "Số tiền giảm (VND)"} name="discount_value" type="number" min="0.01" max={discountType === "PERCENTAGE" ? "100" : undefined} step="0.01" defaultValue={String(coupon?.discount_value ?? "")} required/>
    <TextInput label="Đơn tối thiểu (VND)" name="minimum_order_amount" type="number" min="0" step="1" defaultValue={String(coupon?.minimum_order_amount ?? 0)} required/>
    <TextInput label="Giảm tối đa (VND, tùy chọn)" name="maximum_discount_amount" type="number" min="0" step="1" defaultValue={coupon?.maximum_discount_amount === null || coupon?.maximum_discount_amount === undefined ? "" : String(coupon.maximum_discount_amount)}/>
    <TextInput label="Tổng lượt sử dụng (để trống: không giới hạn)" name="usage_limit" type="number" min={coupon?.usage_count ?? 0} step="1" defaultValue={coupon?.usage_limit === null || coupon?.usage_limit === undefined ? "" : String(coupon.usage_limit)} description={coupon ? `Đã sử dụng ${coupon.usage_count} lượt.` : ""}/>
    <TextInput label="Lượt sử dụng tối đa mỗi khách" name="per_customer_limit" type="number" min="1" step="1" defaultValue={coupon?.per_customer_limit === null || coupon?.per_customer_limit === undefined ? "" : String(coupon.per_customer_limit)} placeholder="Để trống: không giới hạn"/>
    <TextInput label="Bắt đầu" name="starts_at" type="datetime-local" defaultValue={localDate(coupon?.starts_at)} required/>
    <TextInput label="Kết thúc" name="ends_at" type="datetime-local" defaultValue={localDate(coupon?.ends_at)} required/>
    <Select label="Phạm vi áp dụng" data={[{ value: "ALL", label: "Toàn bộ sản phẩm" }, { value: "CATEGORIES", label: "Danh mục cụ thể" }, { value: "PRODUCTS", label: "Sản phẩm cụ thể" }]} value={scope} onChange={(value) => { const next = value as Scope | null; if (next) setScope(next); }}/>
    {scope === "CATEGORIES" ? <MultiSelect className={styles.full} label="Danh mục được áp dụng" data={categories} value={categoryIds} onChange={setCategoryIds} searchable clearable required maxValues={100}/> : null}
    {scope === "PRODUCTS" ? <MultiSelect className={styles.full} label="Sản phẩm được áp dụng" data={products} value={productIds} onChange={setProductIds} searchable clearable required maxValues={100}/> : null}
    <TextInput className={styles.full} label="Mô tả" name="description" defaultValue={coupon?.description ?? ""} maxLength={5000}/>
    <label className={styles.full}><input type="checkbox" checked={active} onChange={(event) => setActive(event.currentTarget.checked)}/> Cho phép sử dụng mã</label>
    {state ? <Text className={`${styles.full} ${state.kind === "error" ? styles.error : styles.success}`} role="status">{state.message}</Text> : null}
    <Group className={styles.full} justify="end"><Button type="submit" loading={pending} disabled={pending}>{pending ? "Đang lưu…" : coupon ? "Lưu thay đổi" : "Tạo mã giảm giá"}</Button></Group>
  </form>;
}

function CouponStatusForm({ coupon }: { coupon: CouponRow }) {
  const [state, action, pending] = useActionState(setCouponActiveAction, null);
  const next = !coupon.is_active;
  return <form action={action} onSubmit={(event) => { if (!window.confirm(next ? `Kích hoạt mã ${coupon.code}?` : `Vô hiệu hóa mã ${coupon.code}? Mã sẽ không áp dụng cho đơn mới.`)) event.preventDefault(); }}>
    <input type="hidden" name="id" value={coupon.id}/><input type="hidden" name="active" value={String(next)}/>
    <Button type="submit" size="xs" variant="light" color={next ? "green" : "red"} loading={pending}>{next ? "Kích hoạt" : "Vô hiệu hóa"}</Button>
    {state ? <Text size="xs" c={state.kind === "error" ? "red" : "green"} role="status">{state.message}</Text> : null}
  </form>;
}

function scopeLabel(scope: Scope, categoryCount: number, productCount: number) {
  if (scope === "CATEGORIES") return `Danh mục (${categoryCount})`;
  if (scope === "PRODUCTS") return `Sản phẩm (${productCount})`;
  return "Toàn bộ sản phẩm";
}
function localDate(value?: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value)).replace(" ", "T");
}
