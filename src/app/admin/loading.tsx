import { Skeleton } from "@mantine/core";

export default function Loading() {
  return <main className="route-state" aria-busy="true" aria-label="Đang tải trang quản trị">
    <Skeleton height={32} width="45%" />
    <div className="route-skeleton">
      {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={180} />)}
    </div>
  </main>;
}
