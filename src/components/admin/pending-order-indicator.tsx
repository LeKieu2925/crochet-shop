import { Badge, Group } from "@mantine/core";

export function PendingOrderIndicator({ count }: { count: number | null }) {
  if (!count) return null;

  return (
    <Group component="span" gap={4} wrap="nowrap" ms={4} aria-label={`${count} đơn chờ xác nhận`}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </svg>
      <Badge color="red" size="sm">{count}</Badge>
    </Group>
  );
}
