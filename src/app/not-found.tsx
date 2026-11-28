import { LinkButton } from "@/components/layout/link-button";

export default function NotFound() {
  return <main className="route-state">
    <h1>Không tìm thấy trang</h1>
    <p>Kiểm tra lại đường dẫn hoặc quay về trang chủ.</p>
    <LinkButton href="/">Về trang chủ</LinkButton>
  </main>;
}
