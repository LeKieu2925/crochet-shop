"use client";

import { Button } from "@mantine/core";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="route-state" role="alert">
    <h1>Không tải được trang</h1>
    <p>Đã có lỗi khi tải nội dung. Bạn có thể thử tải lại.</p>
    <Button onClick={reset}>Thử lại</Button>
  </main>;
}
