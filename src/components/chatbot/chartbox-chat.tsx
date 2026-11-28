"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type UIEvent } from "react";
import Image from "next/image";
import styles from "./chartbox.module.css";

type Message = { role: "user" | "assistant"; content: string; imagePreview?: string; failed?: boolean };
type PendingImage = { name: string; dataUrl: string; previewUrl: string };
const suggestions = [
  "Ký hiệu MR, sc, inc trong chart là gì?",
  "Móc thú bông bằng len cotton thì chọn kim cỡ nào?",
  "Hàng móc của mình bị xoắn và lệch, nên kiểm tra gì?",
];

export function ChartboxChat({ chartSlug }: { chartSlug?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [image, setImage] = useState<PendingImage | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef(new Set<string>());

  useEffect(() => {
    const retained = new Set(messages.flatMap((message) => message.imagePreview ? [message.imagePreview] : []));
    if (image) retained.add(image.previewUrl);
    for (const url of previewUrls.current) if (!retained.has(url)) { URL.revokeObjectURL(url); previewUrls.current.delete(url); }
  }, [messages, image]);
  useEffect(() => () => { for (const url of previewUrls.current) URL.revokeObjectURL(url); }, []);
  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript && followLatest.current) transcript.scrollTop = transcript.scrollHeight;
  }, [messages, pending]);

  function trackTranscriptScroll(event: UIEvent<HTMLDivElement>) {
    const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
    followLatest.current = scrollHeight - scrollTop - clientHeight <= 32;
  }

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const content = (suggested ?? question).trim();
    if (!content || pending || content.length > 1200) return;
    const userMessage: Message = { role: "user", content, ...(image ? { imagePreview: image.previewUrl } : {}) };
    followLatest.current = true;
    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    setImage(null);
    setError("");
    setPending(true);
    try {
      const history = messages.filter((message) => !message.failed);
      if (history[0]?.role === "assistant") history.shift();
      if (history.at(-1)?.role === "user") history.pop();
      const recentHistory = history.slice(-6);
      if (recentHistory[0]?.role === "assistant") recentHistory.shift();
      const apiUserMessage = { role: "user" as const, content, ...(image ? { imageDataUrl: image.dataUrl } : {}) };
      const context: Array<{ role: "user" | "assistant"; content: string; imageDataUrl?: string }> = [...recentHistory, apiUserMessage].map((message, index, selected) => ({
        role: message.role,
        content: message.content,
        ...(index === selected.length - 1 && "imageDataUrl" in message && message.imageDataUrl ? { imageDataUrl: message.imageDataUrl } : {}),
      }));
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: context, ...(chartSlug ? { chartSlug } : {}) }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result && typeof result === "object" && typeof (result as { error?: unknown }).error === "string" ? (result as { error: string }).error : "Không gửi được câu hỏi. Hãy thử lại.";
        throw new Error(message);
      }
      const answer = result && typeof result === "object" && typeof (result as { answer?: unknown }).answer === "string" ? (result as { answer: string }).answer : "AI chưa trả về nội dung. Hãy thử lại.";
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (sendError) {
      setMessages((current) => current.map((message, index) => index === current.length - 1 && message.role === "user" ? { ...message, failed: true } : message));
      setError(sendError instanceof Error ? sendError.message : "Không kết nối được Chartbox AI. Hãy thử lại.");
    } finally {
      setPending(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  }

  async function chooseImage(file?: File) {
    setError("");
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) { setError("Chỉ hỗ trợ ảnh PNG hoặc JPEG."); return; }
    if (file.size > 3_000_000) { setError("Ảnh cần nhỏ hơn 3 MB."); return; }
    try {
      const dataUrl = await readDataUrl(file);
      if (image) { URL.revokeObjectURL(image.previewUrl); previewUrls.current.delete(image.previewUrl); }
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      setImage({ name: file.name, dataUrl, previewUrl });
    }
    catch { setError("Không đọc được ảnh. Hãy chọn ảnh khác."); }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void sendMessage(); }
  }

  return <section className={styles.chat} aria-labelledby="chartbox-title">
    <header className={styles.toolbar}>
      <h1 id="chartbox-title">Chartbox AI</h1>
      <button type="button" className={styles.clearButton} disabled={pending} onClick={() => { setMessages([]); setError(""); setImage(null); setQuestion(""); }}>Chat mới</button>
    </header>
    {chartSlug ? <p className={styles.context}>Chart đang tham khảo: <strong>{chartSlug}</strong></p> : null}
    <div ref={transcriptRef} onScroll={trackTranscriptScroll} tabIndex={0} className={styles.transcript} role="log" aria-label="Tin nhắn" aria-relevant="additions text">
      {!messages.length ? <div className={styles.welcome}><h2>Gợi ý câu hỏi</h2><div className={styles.suggestions}>{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => void sendMessage(undefined, suggestion)} disabled={pending}>{suggestion}</button>)}</div></div> : messages.map((message, index) => <article key={`${index}-${message.role}`} className={`${styles.message} ${message.role === "user" ? styles.userMessage : styles.assistantMessage}`}>
        <div className={styles.messageLabel}>{message.role === "user" ? "Bạn" : "Chartbox AI"}</div>
        {message.imagePreview ? <Image className={styles.messageImage} src={message.imagePreview} width={720} height={480} unoptimized alt="Ảnh chart bạn đã gửi" /> : null}
        <p>{message.content}</p>
      </article>)}
      {pending ? <div className={`${styles.message} ${styles.assistantMessage}`}><div className={styles.messageLabel}>Chartbox AI</div><p className={styles.thinking}><span /><span /><span /> Đang xem câu hỏi…</p></div> : null}
    </div>
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    {image ? <div className={styles.imageAttachment}><Image src={image.previewUrl} width={96} height={96} unoptimized alt="Ảnh chart sắp gửi" /><span>{image.name}</span><button type="button" onClick={() => setImage(null)} aria-label="Bỏ ảnh đính kèm">×</button></div> : null}
    <form className={styles.composer} onSubmit={(event) => void sendMessage(event)}>
      <textarea ref={inputRef} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={onKeyDown} maxLength={1200} rows={2} placeholder="Nhập câu hỏi…" aria-label="Câu hỏi cho Chartbox AI" disabled={pending} />
      <div className={styles.composerFooter}>
        <div className={styles.composerTools}><button type="button" onClick={() => imageInputRef.current?.click()} disabled={pending}>Đính kèm ảnh</button><input ref={imageInputRef} type="file" accept="image/png,image/jpeg" hidden onChange={(event) => { void chooseImage(event.target.files?.[0]); event.currentTarget.value = ""; }} />{question.length >= 1000 ? <span>{question.length}/1.200</span> : null}</div>
        <button className={styles.sendButton} type="submit" disabled={pending || !question.trim()}>{pending ? "Đang gửi…" : "Gửi"}</button>
      </div>
    </form>
  </section>;
}

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Invalid image"));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}
