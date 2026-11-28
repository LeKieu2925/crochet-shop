"use client";

import { useActionState } from "react";
import { Button, Group, Stack, TextInput, Textarea } from "@mantine/core";
import type { AccountActionState } from "@/types/account";
import type { Category } from "@/types/catalog";
import { adminOrderActions, type OrderStatus, type PaymentStatus } from "@/lib/order-status";
import { deleteCategoryAction, saveCategoryAction, saveLearningContentAction, setCategoryActiveAction, setContentPublishedAction, updateOrderPaymentStatusAction, updateOrderStatusAction } from "@/app/admin/actions";

type RecordData = Record<string, unknown>;
type AdminAction = (state: AccountActionState, form: FormData) => Promise<AccountActionState>;

function Feedback({ state }: { state: AccountActionState }) { return state ? <p role="status" className={state.kind === "error" ? "admin-error" : "admin-success"}>{state.message}</p> : null; }

function ConfirmForm({ action, fields, label, confirmMessage, dangerous = false }: { action: AdminAction; fields: Record<string, string>; label: string; confirmMessage: string; dangerous?: boolean }) {
  const [state, formAction, pending] = useActionState(action, null);
  return <form action={formAction} onSubmit={(event) => { if (!window.confirm(confirmMessage)) event.preventDefault(); }} className="admin-inline-form">
    {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
    <Button type="submit" size="xs" variant="light" color={dangerous ? "red" : undefined} loading={pending}>{label}</Button>
    <Feedback state={state} />
  </form>;
}

export function CategoryEditor({ item }: { item?: Category }) {
  const [state, action, pending] = useActionState(saveCategoryAction, null);
  return <form action={action}>
    <Stack gap="sm" maw={640}>
      <input type="hidden" name="id" value={String(item?.id ?? "")} />
      <TextInput name="name" label="Tên danh mục" defaultValue={String(item?.name ?? "")} maxLength={100} required />
      <TextInput name="slug" label="Slug" defaultValue={String(item?.slug ?? "")} maxLength={120} placeholder="Tự tạo từ tên nếu để trống" />
      <Textarea name="description" label="Mô tả" defaultValue={String(item?.description ?? "")} maxLength={5000} rows={3} />
      <TextInput name="image_url" type="url" label="Liên kết ảnh" defaultValue={String(item?.image_url ?? "")} placeholder="https://..." />
      <Feedback state={state} />
      <Group justify="flex-end">
        <Button type="submit" loading={pending}>{item ? "Lưu thay đổi" : "Thêm danh mục"}</Button>
      </Group>
    </Stack>
  </form>;
}

export function CategoryStatus({ id, active }: { id: string; active: boolean }) { return <ConfirmForm action={setCategoryActiveAction} fields={{ id, active: String(!active) }} label={active ? "Ẩn" : "Hiện"} confirmMessage={active ? "Ẩn danh mục khỏi cửa hàng? Danh mục và sản phẩm liên quan vẫn được giữ." : "Hiện lại danh mục trên cửa hàng?"} dangerous={active} />; }

export function CategoryDelete({ id, productCount }: { id: string; productCount: number }) {
  if (productCount > 0) return <Button size="xs" color="red" variant="light" disabled title="Chuyển sản phẩm sang danh mục khác trước khi xóa">Xóa</Button>;
  return <ConfirmForm action={deleteCategoryAction} fields={{ id }} label="Xóa" confirmMessage="Xóa danh mục này? Thao tác này không thể hoàn tác." dangerous />;
}

export function LearningEditor({ kind, item }: { kind: "lesson" | "chart"; item?: RecordData }) {
  const [state, action, pending] = useActionState(saveLearningContentAction, null);
  return <form action={action} className="admin-form">
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={String(item?.id ?? "")} />
    <label>Tiêu đề<input name="title" defaultValue={String(item?.title ?? "")} maxLength={200} required /></label>
    <label>Slug<input name="slug" defaultValue={String(item?.slug ?? "")} maxLength={220} placeholder="Để trống để tự tạo" /></label>
    <label>Mô tả<textarea name="description" defaultValue={String(item?.description ?? "")} rows={2} maxLength={5000} /></label>
    {kind === "lesson" ? <><label>Chủ đề<input name="topic" defaultValue={String(item?.topic ?? "")} maxLength={100} /></label><label>Nội dung<textarea name="content" defaultValue={String(item?.content ?? "")} rows={4} /></label><label>URL ảnh đại diện<input name="image_url" type="url" defaultValue={String(item?.thumbnail_url ?? "")} /></label></> : <><label>Chủ đề<input name="topic" defaultValue={String(item?.theme ?? "")} maxLength={100} required /></label><label>URL ảnh Chart<input name="image_url" type="url" defaultValue={String(item?.image_url ?? "")} required /></label></>}
    <label>Video URL<input name="video_url" type="url" defaultValue={String(item?.video_url ?? "")} /></label>
    <label>Cấp độ<select name="level" defaultValue={String(item?.level ?? "BEGINNER")}><option value="BEGINNER">Cơ bản</option><option value="INTERMEDIATE">Trung cấp</option><option value="ADVANCED">Nâng cao</option></select></label>
    <label>Nguyên liệu (JSON)<textarea name="materials" defaultValue={jsonText(item?.materials)} rows={2} placeholder='["Len", "Kim móc"]' /></label>
    <label>{kind === "lesson" ? "Các bước (JSON mảng)" : "Hướng dẫn (JSON)"}<textarea name="steps" defaultValue={jsonText(kind === "lesson" ? item?.steps : item?.instructions)} rows={3} placeholder='[]' /></label>
    {kind === "chart" ? <label>Ký hiệu (JSON)<textarea name="symbols" defaultValue={jsonText(item?.symbols)} rows={2} /></label> : null}
    <label className="admin-check"><input type="checkbox" name="published" defaultChecked={Boolean(item?.is_published)} /> Xuất bản</label>
    <button className="admin-button" disabled={pending}>{pending ? "Đang lưu…" : item ? "Lưu thay đổi" : "Tạo nội dung"}</button><Feedback state={state} />
  </form>;
}

function jsonText(value: unknown) { return value == null ? "" : typeof value === "string" ? value : JSON.stringify(value, null, 2); }

export function ContentStatus({ kind, id, published }: { kind: "lesson" | "chart"; id: string; published: boolean }) { return <ConfirmForm action={setContentPublishedAction} fields={{ kind, id, published: String(!published) }} label={published ? "Ẩn nội dung" : "Xuất bản"} confirmMessage={published ? "Ẩn nội dung này khỏi người dùng? Dữ liệu vẫn được giữ lại." : "Xuất bản nội dung này?"} dangerous={published} />; }

const orderConfirmMessages: Partial<Record<OrderStatus, string>> = {
  CANCELLED: "Hủy đơn hàng và hoàn số lượng về tồn kho?",
  RETURNED: "Xác nhận cửa hàng đã nhận hàng trả?",
  RETURN_REJECTED: "Từ chối yêu cầu trả hàng này?",
};

export function OrderStatusForm({ id, status, payment }: { id: string; status: OrderStatus; payment: PaymentStatus }) {
  const [state, action, pending] = useActionState(updateOrderStatusAction, null);
  const next = Object.entries(adminOrderActions[status] ?? {});
  if (!next.length) return null;

  return <form action={action} className="admin-inline-form" onSubmit={(event) => {
    const nextStatus = new FormData(event.currentTarget).get("status") as OrderStatus;
    const message = orderConfirmMessages[nextStatus];
    if (message && !window.confirm(message)) event.preventDefault();
  }}>
    <input type="hidden" name="id" value={id} />
    <select aria-label="Thao tác với đơn hàng" name="status" defaultValue="" required>
      <option value="" disabled>Chọn thao tác</option>
      {next.map(([value, label]) => {
        const requiresRefund = payment === "PAID" && (value === "CANCELLED" || value === "RETURNED");
        return <option key={value} value={value} disabled={requiresRefund}>{label}{requiresRefund ? " (cần hoàn tiền)" : ""}</option>;
      })}
    </select>
    <button className="admin-button-secondary" disabled={pending}>Cập nhật</button>
    <Feedback state={state} />
  </form>;
}

export function OrderPaymentStatusForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(updateOrderPaymentStatusAction, null);
  const next = status === "UNPAID" ? "PAID" : status === "PAID" ? "REFUNDED" : null;
  if (!next) return <span className="admin-muted">Đã hoàn tiền</span>;
  const label = next === "PAID" ? "Đã thanh toán" : "Đã hoàn tiền";
  return <form action={action} className="admin-inline-form" onSubmit={(event) => { if (next === "REFUNDED" && !window.confirm("Xác nhận đã hoàn tiền cho đơn hàng này?")) event.preventDefault(); }}><input type="hidden" name="id" value={id} /><input type="hidden" name="payment_status" value={next} /><button className="admin-button-secondary" disabled={pending}>{pending ? "Đang lưu…" : label}</button><Feedback state={state} /></form>;
}
