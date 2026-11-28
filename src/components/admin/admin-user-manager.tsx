"use client";

import Form from "next/form";
import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar, Badge, Button, Group, Modal, Pagination, Select, Stack, Table, Text, TextInput, Textarea } from "@mantine/core";
import { updateAdminUserAction } from "@/app/admin/actions";
import type { AccountActionState } from "@/types/account";
import type { getAdminUsers } from "@/services/admin.service";
import styles from "@/app/admin/users/admin-users.module.css";

type UserRow = Awaited<ReturnType<typeof getAdminUsers>>["data"][number];
type RoleFilter = "USER" | "ADMIN" | "";
type ActiveFilter = "active" | "inactive" | "";
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
const orderLabels: Record<string, string> = { PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", PREPARING: "Đang chuẩn bị", SHIPPING: "Đang giao", COMPLETED: "Đã giao", CANCELLED: "Đã hủy" };

export function AdminUserManager({ users, page, pageCount, total, query, role, active, actorId }: {
  users: UserRow[]; page: number; pageCount: number; total: number; query: string; role: RoleFilter; active: ActiveFilter; actorId: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<UserRow | null>(null);
  return <>
    <Form key={JSON.stringify([query, role, active])} action="/admin/users" className={styles.filters}>
      <TextInput name="q" label="Tìm người dùng" placeholder="Họ tên, email hoặc số điện thoại" defaultValue={query}/>
      <Select name="role" label="Vai trò" placeholder="Tất cả" clearable data={[{ value: "USER", label: "Khách hàng" }, { value: "ADMIN", label: "Quản trị viên" }]} defaultValue={role || null}/>
      <Select name="active" label="Trạng thái tài khoản" placeholder="Tất cả" clearable data={[{ value: "active", label: "Đang hoạt động" }, { value: "inactive", label: "Đã khóa" }]} defaultValue={active || null}/>
      <Button type="submit">Lọc tài khoản</Button>
      <Button component={Link} href="/admin/users" variant="default">Xóa bộ lọc</Button>
    </Form>

    <div className={styles.tableWrap}>
      <Table.ScrollContainer minWidth={1120}>
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead><Table.Tr><Table.Th>Mã / ảnh</Table.Th><Table.Th>Họ tên / email</Table.Th><Table.Th>Điện thoại</Table.Th><Table.Th>Vai trò</Table.Th><Table.Th>Tài khoản</Table.Th><Table.Th>Đơn hàng</Table.Th><Table.Th>Đã chi tiêu</Table.Th><Table.Th>Ngày đăng ký</Table.Th><Table.Th>Chi tiết</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{users.map((user) => <Table.Tr key={user.id}>
            <Table.Td><Group gap="xs" wrap="nowrap"><Avatar src={user.avatar_url} alt={user.full_name} radius="xl" size={38}>{user.full_name.slice(0, 1).toUpperCase()}</Avatar><Text className={styles.userCode} title={`ID: ${user.id}`}>US-{user.id.replaceAll("-", "").slice(0, 8).toUpperCase()}</Text></Group></Table.Td>
            <Table.Td><Text fw={650}>{user.full_name}</Text><Text size="xs" c="dimmed" maw={210} truncate title={user.email ?? "Email không khả dụng"}>{user.email ?? "Email không khả dụng"}</Text></Table.Td>
            <Table.Td>{user.phone || <Text size="sm" c="dimmed">Chưa cập nhật</Text>}</Table.Td>
            <Table.Td><Badge color={user.role === "ADMIN" ? "violet" : "blue"} variant="light">{user.role === "ADMIN" ? "ADMIN" : "USER"}</Badge></Table.Td>
            <Table.Td><Badge color={user.is_active ? "green" : "red"} variant="light">{user.is_active ? "Hoạt động" : "Đã khóa"}</Badge></Table.Td>
            <Table.Td>{user.orderCount}</Table.Td><Table.Td>{money.format(user.totalSpent)}</Table.Td>
            <Table.Td>{dateTime.format(new Date(user.registeredAt))}</Table.Td>
            <Table.Td><Button size="xs" variant="light" radius="md" onClick={() => setSelected(user)}>Xem chi tiết</Button></Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </div>
    {users.length ? <Group justify="space-between" mt="md"><Text size="sm" c="dimmed">Trang {page}/{pageCount} · {total} tài khoản</Text><Pagination total={pageCount} value={page} onChange={(next) => {
      const params = new URLSearchParams(); if (query) params.set("q", query); if (role) params.set("role", role); if (active) params.set("active", active); params.set("page", String(next));
      router.push(`/admin/users?${params.toString()}`);
    }}/></Group> : null}
    {!users.length ? <div className={styles.empty}>Không tìm thấy tài khoản phù hợp.</div> : null}
    <Modal opened={selected !== null} onClose={() => setSelected(null)} title={selected ? `Tài khoản: ${selected.full_name}` : "Chi tiết tài khoản"} size="xl" centered radius="lg">
      {selected ? <UserDetails user={selected} actorId={actorId}/> : null}
    </Modal>
  </>;
}

function UserDetails({ user, actorId }: { user: UserRow; actorId: string }) {
  const isSelf = user.id === actorId;
  return <Stack gap="lg">
    <Group align="flex-start" wrap="nowrap">
      <Avatar src={user.avatar_url} alt={user.full_name} radius="xl" size={72}>{user.full_name.slice(0, 1).toUpperCase()}</Avatar>
      <div><Text fw={700} size="lg">{user.full_name}</Text><Text>{user.email ?? "Email không khả dụng"}</Text><Text size="sm" c="dimmed">Mã người dùng: {user.id}</Text><Text size="sm" c="dimmed">{user.phone || "Chưa có số điện thoại"}</Text></div>
    </Group>

    <section className={styles.summary}>
      <div><Text size="sm" c="dimmed">Đơn hàng</Text><Text fw={700} size="lg">{user.orderCount}</Text></div>
      <div><Text size="sm" c="dimmed">Chi tiêu đơn đã giao</Text><Text fw={700} size="lg">{money.format(user.totalSpent)}</Text></div>
      <div><Text size="sm" c="dimmed">Ngày đăng ký</Text><Text fw={600}>{dateTime.format(new Date(user.registeredAt))}</Text></div>
    </section>

    <section><Text fw={700} mb="xs">Chỉnh sửa hồ sơ và quyền truy cập</Text><UserEditor user={user} isSelf={isSelf}/></section>

    <section><Text fw={700} mb="xs">Lịch sử mua hàng</Text>
      {user.orders.length ? <div className={styles.tableWrap}><Table.ScrollContainer minWidth={580}><Table withTableBorder striped><Table.Thead><Table.Tr><Table.Th>Mã đơn</Table.Th><Table.Th>Ngày</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Tổng tiền</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{user.orders.map((order) => <Table.Tr key={order.id}><Table.Td>{order.order_code}</Table.Td><Table.Td>{dateTime.format(new Date(order.created_at))}</Table.Td><Table.Td>{orderLabels[order.status] ?? order.status}</Table.Td><Table.Td>{money.format(order.total_amount)}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer></div> : <Text size="sm" c="dimmed">Người dùng chưa có đơn hàng.</Text>}
    </section>
  </Stack>;
}

function UserEditor({ user, isSelf }: { user: UserRow; isSelf: boolean }) {
  const [state, formAction, pending] = useActionState(updateAdminUserAction, null);
  return <form action={formAction} className={styles.editor} onSubmit={(event) => {
    const form = new FormData(event.currentTarget);
    const roleChanged = form.get("role") !== user.role;
    const activeChanged = form.get("is_active") !== String(user.is_active);
    if ((roleChanged || activeChanged) && !window.confirm(`${roleChanged ? `Đổi quyền từ ${user.role} sang ${String(form.get("role"))}` : ""}${roleChanged && activeChanged ? " và " : ""}${activeChanged ? String(form.get("is_active")) === "false" ? "khóa" : "mở khóa" : ""} tài khoản ${user.full_name}?`)) event.preventDefault();
  }}>
    <input type="hidden" name="id" value={user.id}/>
    <TextInput name="full_name" label="Họ và tên" defaultValue={user.full_name} maxLength={100} required/>
    <TextInput label="Email (do Supabase Auth quản lý)" value={user.email ?? ""} readOnly/>
    <TextInput name="phone" label="Số điện thoại" defaultValue={user.phone ?? ""} maxLength={20}/>
    <TextInput name="avatar_url" label="URL ảnh đại diện" defaultValue={user.avatar_url ?? ""} type="url"/>
    <Textarea name="default_address" label="Địa chỉ mặc định" defaultValue={user.default_address ?? ""} maxLength={1000} autosize minRows={2} maxRows={4}/>
    {isSelf ? <><input type="hidden" name="role" value={user.role}/><input type="hidden" name="is_active" value="true"/><Text size="xs" c="dimmed">Không thể tự đổi quyền hoặc khóa tài khoản đang đăng nhập.</Text></> : <>
      <Select name="role" label="Vai trò" defaultValue={user.role} data={[{ value: "USER", label: "Khách hàng (USER)" }, { value: "ADMIN", label: "Quản trị viên (ADMIN)" }]}/>
      <Select name="is_active" label="Trạng thái tài khoản" defaultValue={String(user.is_active)} data={[{ value: "true", label: "Đang hoạt động" }, { value: "false", label: "Khóa tài khoản" }]}/>
    </>}
    <Button type="submit" loading={pending} disabled={pending}>{pending ? "Đang lưu…" : "Lưu thay đổi"}</Button>
    <ActionFeedback state={state}/>
  </form>;
}

function ActionFeedback({ state }: { state: AccountActionState }) {
  if (!state) return null;
  return <Text role="status" size="sm" c={state.kind === "error" ? "red" : "green"}>{state.message}</Text>;
}
