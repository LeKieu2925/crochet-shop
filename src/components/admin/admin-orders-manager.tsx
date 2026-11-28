"use client";

import { useState } from "react";
import { Button, Modal, Stack, Table, Text } from "@mantine/core";
import { OrderPaymentStatusForm, OrderStatusForm } from "@/components/admin/admin-controls";
import { orderHistoryLabel, orderLabels, paymentLabels } from "@/lib/order-status";
import type { getAdminOrders } from "@/services/admin.service";

type Order = Awaited<ReturnType<typeof getAdminOrders>>["data"][number];
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const dateTime = (value: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(value));

export function AdminOrdersManager({ orders, historyAvailable }: { orders: Order[]; historyAvailable: boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = orders.find((order) => order.id === selectedId);
  return <>
    <div className="admin-panel" style={{ overflowX: "auto" }}>
      <Table.ScrollContainer minWidth={1050}>
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead><Table.Tr><Table.Th>Mã đơn / ngày đặt</Table.Th><Table.Th>Khách hàng</Table.Th><Table.Th>Điện thoại</Table.Th><Table.Th>Thanh toán</Table.Th><Table.Th>Tổng tiền</Table.Th><Table.Th>Trạng thái đơn</Table.Th><Table.Th>Thao tác</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{orders.map((order) => <Table.Tr key={order.id}>
            <Table.Td><strong>{order.order_code}</strong><br/><small>{dateTime(order.created_at)}</small></Table.Td>
            <Table.Td>{order.recipient_name}</Table.Td><Table.Td>{order.recipient_phone}</Table.Td>
            <Table.Td>{order.payment_method === "COD" ? "COD" : "Chuyển khoản"}<br/><span className="admin-badge">{paymentLabels[order.payment_status]}</span></Table.Td>
            <Table.Td>{money.format(order.total_amount)}</Table.Td>
            <Table.Td><span className="admin-badge">{orderLabels[order.status] ?? order.status}</span></Table.Td>
            <Table.Td>
              <Stack gap="xs">
                <Button size="xs" variant="light" onClick={() => setSelectedId(order.id)}>Chi tiết / In</Button>
                {historyAvailable ? <>
                  <OrderStatusForm key={order.status} id={order.id} status={order.status} payment={order.payment_status} />
                  {order.status !== "CANCELLED" && order.status !== "RETURNED" && <OrderPaymentStatusForm id={order.id} status={order.payment_status} />}
                </> : <small className="admin-muted">Cần áp dụng migration để cập nhật</small>}
              </Stack>
            </Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </div>
    <Modal opened={Boolean(selected)} onClose={() => setSelectedId(null)} title={selected ? `Đơn hàng ${selected.order_code}` : "Chi tiết đơn hàng"} size="xl" centered>
      {selected ? <OrderDetails order={selected}/> : null}
    </Modal>
  </>;
}

function OrderDetails({ order }: { order: Order }) {
  return <>
    <div id="order-print-area" className="order-print-area">
      <h2>Đơn hàng {order.order_code}</h2>
      <p>Ngày đặt: {dateTime(order.created_at)} · {orderLabels[order.status]} · {order.payment_method === "COD" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản"} / {paymentLabels[order.payment_status]}</p>
      <h3>Thông tin người nhận</h3>
      <p>{order.recipient_name} · {order.recipient_phone}<br/>{order.shipping_address}</p>
      {order.customer ? <p>Tài khoản: {order.customer.full_name}{order.customer.phone ? ` · ${order.customer.phone}` : ""}</p> : <p>Đơn hàng của khách không đăng nhập</p>}
      <h3>Sản phẩm</h3>
      <Table withTableBorder withColumnBorders striped>
        <Table.Thead><Table.Tr><Table.Th>Sản phẩm</Table.Th><Table.Th>Màu</Table.Th><Table.Th>Số lượng</Table.Th><Table.Th>Đơn giá</Table.Th><Table.Th>Thành tiền</Table.Th></Table.Tr></Table.Thead>
        <Table.Tbody>{order.items.map((item) => <Table.Tr key={item.id}><Table.Td>{item.product_name_snapshot}</Table.Td><Table.Td>{item.color || "—"}</Table.Td><Table.Td>{item.quantity}</Table.Td><Table.Td>{money.format(item.unit_price)}</Table.Td><Table.Td>{money.format(item.subtotal)}</Table.Td></Table.Tr>)}</Table.Tbody>
      </Table>
      <Stack gap={3} mt="md" align="flex-end">
        <Text size="sm">Tạm tính: {money.format(order.subtotal)}</Text>
        <Text size="sm">Giảm giá{order.promotion_code_snapshot ? ` (${order.promotion_code_snapshot})` : ""}: −{money.format(order.discount_amount)}</Text>
        <Text size="sm">Phí vận chuyển: {money.format(order.shipping_fee)}</Text>
        <Text fw={700}>Tổng thanh toán: {money.format(order.total_amount)}</Text>
      </Stack>
      {order.note ? <p><strong>Ghi chú:</strong> {order.note}</p> : null}
      <h3>Lịch sử thay đổi</h3>
      {order.history.length ? <ol>{order.history.map((entry) => <li key={entry.id}>{dateTime(entry.created_at)} — {entry.previous_status ? `${orderHistoryLabel(entry.previous_status, entry.event_type)} → ` : ""}{orderHistoryLabel(entry.new_status, entry.event_type)}{entry.note ? ` (${entry.note})` : ""}</li>)}</ol> : <p>Chưa có lịch sử.</p>}
    </div>
    <div className="admin-inline-form"><Button onClick={() => window.print()}>In chi tiết đơn hàng</Button></div>
  </>;
}
