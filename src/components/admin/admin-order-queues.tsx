"use client";

import Link from "next/link";
import { Button, Group } from "@mantine/core";
import { PendingOrderIndicator } from "@/components/admin/pending-order-indicator";

export function AdminOrderQueues({ pendingView, pendingCount }: { pendingView: boolean; pendingCount: number | null }) {
  return (
    <Group component="nav" aria-label="Nhóm đơn hàng" mb="md">
      <Button
        component={Link}
        href="/admin/orders"
        variant={pendingView ? "filled" : "light"}
        aria-current={pendingView ? "page" : undefined}
        rightSection={pendingCount ? <PendingOrderIndicator count={pendingCount} /> : undefined}
      >
        Chờ xác nhận
      </Button>
      <Button
        component={Link}
        href="/admin/orders?queue=managed"
        variant={pendingView ? "light" : "filled"}
        aria-current={pendingView ? undefined : "page"}
      >
        Quản lý đơn
      </Button>
    </Group>
  );
}
