import type { Metadata } from "next";
import { ChartboxChat } from "@/components/chatbot/chartbox-chat";
import styles from "@/components/chatbot/chartbox.module.css";

export const metadata: Metadata = {
  title: "Chartbox AI | Crochet Shop",
  description: "Trợ lý AI giải thích chart và hỗ trợ học móc len.",
};

export default async function ChatbotPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const value = Array.isArray(params.chart) ? params.chart[0] : params.chart;
  const chartSlug = value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 220 ? value : undefined;
  return <main className={styles.page}><div className={styles.container}>
    <ChartboxChat chartSlug={chartSlug}/>
    <p className={styles.privacyNote}>Câu hỏi và ảnh được gửi đến Google Gemini. Ảnh không lưu trong lịch sử máy chủ.</p>
  </div></main>;
}
