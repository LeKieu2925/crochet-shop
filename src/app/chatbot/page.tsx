import type { Metadata } from "next";
import { ChartboxChat } from "@/components/chatbot/chartbox-chat";
import styles from "@/components/chatbot/chartbox.module.css";

export const metadata: Metadata = {
  title: "Chartbox AI | Crochet Shop",
  description: "Trợ lý AI giải thích chart và hỗ trợ học móc len.",
};

export default function ChatbotPage() {
  return <main className={styles.page}><div className={styles.container}>
    <header className={styles.header}><p className={styles.eyebrow}>TRỢ LÝ HỌC MÓC LEN</p><h1>Chartbox AI</h1><p>Hỏi về ký hiệu chart, cách làm từng bước, lựa chọn len và kim, hoặc gửi ảnh chart để cùng xem.</p></header>
    <ChartboxChat />
    <p className={styles.privacyNote}>Câu hỏi và ảnh được gửi qua máy chủ Crochet Shop đến xAI để tạo câu trả lời. Ảnh không được lưu trong lịch sử phía máy chủ.</p>
  </div></main>;
}
