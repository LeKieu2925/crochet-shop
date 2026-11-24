"use client";

import { useActionState } from "react";
import type { AccountActionState } from "@/types/account";
import { saveCategoryAction, saveLearningContentAction, savePromotionAction, setCategoryActiveAction, setContentPublishedAction, setPromotionActiveAction, setUserActiveAction, updateOrderStatusAction } from "@/app/admin/actions";

type RecordData = Record<string, unknown>;
type AdminAction = (state: AccountActionState, form: FormData) => Promise<AccountActionState>;

function Feedback({ state }: { state: AccountActionState }) { return state ? <p role="status" className={state.kind === "error" ? "admin-error" : "admin-success"}>{state.message}</p> : null; }

function ConfirmForm({ action, fields, label, confirmMessage, dangerous = false }: { action: AdminAction; fields: Record<string, string>; label: string; confirmMessage: string; dangerous?: boolean }) {
  const [state, formAction, pending] = useActionState(action, null);
  return <form action={formAction} onSubmit={(event) => { if (!window.confirm(confirmMessage)) event.preventDefault(); }} className="admin-inline-form">
    {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
    <button type="submit" disabled={pending} className={dangerous ? "admin-danger-button" : "admin-button-secondary"}>{pending ? "Đang lưu…" : label}</button><Feedback state={state} />
  </form>;
}

export function CategoryEditor({ item }: { item?: RecordData }) {
  const [state, action, pending] = useActionState(saveCategoryAction, null);
  return <form action={action} className="admin-form">
    <input type="hidden" name="id" value={String(item?.id ?? "")} />
    <label>Tên danh mục<input name="name" defaultValue={String(item?.name ?? "")} maxLength={100} required /></label>
    <label>Slug<input name="slug" defaultValue={String(item?.slug ?? "")} maxLength={120} placeholder="Để trống để tự tạo" /></label>
    <label>Mô tả<textarea name="description" defaultValue={String(item?.description ?? "")} maxLength={5000} rows={2} /></label>
    <label>URL ảnh<input name="image_url" type="url" defaultValue={String(item?.image_url ?? "")} /></label>
    <button className="admin-button" disabled={pending}>{pending ? "Đang lưu…" : item ? "Lưu danh mục" : "Tạo danh mục"}</button><Feedback state={state} />
  </form>;
}

export function CategoryStatus({ id, active }: { id: string; active: boolean }) { return <ConfirmForm action={setCategoryActiveAction} fields={{ id, active: String(!active) }} label={active ? "Ngừng hoạt động" : "Kích hoạt"} confirmMessage={active ? "Ngừng danh mục này? Danh mục và sản phẩm liên quan vẫn được giữ." : "Kích hoạt lại danh mục?"} dangerous={active} />; }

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

export function OrderStatusForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(updateOrderStatusAction, null);
  const next = status === "PENDING" ? ["PENDING", "CONFIRMED", "CANCELLED"] : status === "CONFIRMED" ? ["CONFIRMED", "SHIPPING", "CANCELLED"] : status === "SHIPPING" ? ["SHIPPING", "COMPLETED"] : [status];
  if (["COMPLETED", "CANCELLED"].includes(status)) return <span className="admin-muted">Đơn đã kết thúc</span>;
  const label: Record<string, string> = { PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", SHIPPING: "Đang giao", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy" };
  return <form action={action} className="admin-inline-form" onSubmit={(event) => { const form = event.currentTarget; if (new FormData(form).get("status") === "CANCELLED" && !window.confirm("Hủy đơn hàng và hoàn số lượng về tồn kho?")) event.preventDefault(); }}><input type="hidden" name="id" value={id} /><select aria-label="Trạng thái đơn hàng" name="status" defaultValue={status}>{next.map((value) => <option key={value} value={value}>{label[value]}</option>)}</select><button className="admin-button-secondary" disabled={pending}>Cập nhật</button><Feedback state={state} /></form>;
}

export function UserStatus({ id, active }: { id: string; active: boolean }) { return <ConfirmForm action={setUserActiveAction} fields={{ id, active: String(!active) }} label={active ? "Vô hiệu hóa" : "Kích hoạt"} confirmMessage={active ? "Vô hiệu hóa tài khoản này? Người dùng sẽ không thể sử dụng dịch vụ." : "Kích hoạt lại tài khoản?"} dangerous={active} />; }

export function PromotionEditor({ item }: { item?: RecordData }) {
  const [state, action, pending] = useActionState(savePromotionAction, null);
  const localDate = (value: unknown) => typeof value === "string" ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value)).replace(" ", "T") : "";
  return <form action={action} className="admin-form">
    <input type="hidden" name="id" value={String(item?.id ?? "")} />
    <label>Mã<input name="code" defaultValue={String(item?.code ?? "")} maxLength={40} required /></label><label>Tên chương trình<input name="name" defaultValue={String(item?.name ?? "")} maxLength={150} required /></label>
    <label>Loại giảm<select name="discount_type" defaultValue={String(item?.discount_type ?? "PERCENTAGE")}><option value="PERCENTAGE">Phần trăm</option><option value="FIXED_AMOUNT">Số tiền cố định</option></select></label>
    <label>Giá trị giảm<input name="discount_value" type="number" min="0.01" step="0.01" defaultValue={String(item?.discount_value ?? "")} required /></label>
    <label>Đơn tối thiểu<input name="minimum_order_amount" type="number" min="0" step="0.01" defaultValue={String(item?.minimum_order_amount ?? 0)} /></label>
    <label>Giảm tối đa<input name="maximum_discount_amount" type="number" min="0" step="0.01" defaultValue={String(item?.maximum_discount_amount ?? "")} /></label>
    <label>Giới hạn lượt dùng<input name="usage_limit" type="number" min="0" step="1" defaultValue={String(item?.usage_limit ?? "")} /></label>
    <label>Bắt đầu<input name="starts_at" type="datetime-local" defaultValue={localDate(item?.starts_at)} required /></label><label>Kết thúc<input name="ends_at" type="datetime-local" defaultValue={localDate(item?.ends_at)} required /></label>
    <label>Mô tả<textarea name="description" defaultValue={String(item?.description ?? "")} rows={2} /></label>
    <label className="admin-check"><input type="checkbox" name="active" defaultChecked={Boolean(item?.is_active ?? true)} /> Đang hoạt động</label>
    <button className="admin-button" disabled={pending}>{pending ? "Đang lưu…" : item ? "Lưu thay đổi" : "Tạo khuyến mãi"}</button><Feedback state={state} />
  </form>;
}

export function PromotionStatus({ id, active }: { id: string; active: boolean }) { return <ConfirmForm action={setPromotionActiveAction} fields={{ id, active: String(!active) }} label={active ? "Ngừng mã" : "Kích hoạt"} confirmMessage={active ? "Ngừng sử dụng mã này?" : "Kích hoạt lại mã này?"} dangerous={active} />; }
