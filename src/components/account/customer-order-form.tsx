"use client";

import { useActionState, useState } from "react";
import { Button, Stack, Text, Textarea } from "@mantine/core";
import { updateCustomerOrderAction } from "@/app/account/orders/actions";
import { customerOrderActions, type CustomerOrderStatus } from "@/lib/order-status";

const confirmations = {
  CANCELLED: "Bạn muốn hủy đơn hàng này?",
  COMPLETED: "Bạn xác nhận đã nhận đủ hàng?",
  RETURN_REQUESTED: "Bạn muốn gửi yêu cầu trả toàn bộ đơn hàng?",
};

export function CustomerOrderForm({ id, status }: { id: string; status: CustomerOrderStatus }) {
  const [state, action, pending] = useActionState(updateCustomerOrderAction, null);
  const [reason, setReason] = useState("");
  return (
    <form action={action} onSubmit={(event) => {
      if (!window.confirm(confirmations[status])) event.preventDefault();
    }}>
      <input name="id" value={id} type="hidden" />
      <input name="status" value={status} type="hidden" />
      <Stack gap="sm" align="flex-start">
        {status === "RETURN_REQUESTED" && (
          <Textarea
            name="reason"
            label="Lý do trả toàn bộ đơn hàng"
            required
            maxLength={500}
            w="100%"
            value={reason}
            onChange={(event) => setReason(event.currentTarget.value)}
          />
        )}
        <Button type="submit" variant="light" color={status === "CANCELLED" ? "red" : undefined} loading={pending}>
          {customerOrderActions[status]}
        </Button>
        {state && <Text role="alert" c="red" size="sm">{state.message}</Text>}
      </Stack>
    </form>
  );
}
