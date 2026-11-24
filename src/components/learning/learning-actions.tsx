"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addLessonCommentAction, toggleChartFavoriteAction } from "@/app/learning-actions";
import type { AccountActionState } from "@/types/account";
import styles from "./learning.module.css";

export function ChartFavoriteButton({ chartId, slug, isFavorite, signedIn }: { chartId: string; slug: string; isFavorite: boolean; signedIn: boolean }) {
  const [state, action, pending] = useActionState(toggleChartFavoriteAction, null);
  if (!signedIn) return <div className={styles.favoriteBar}><Link className={styles.secondaryButton} href={`/account/login?next=${encodeURIComponent(`/charts/${slug}`)}`}>Đăng nhập để lưu Chart yêu thích</Link></div>;
  const saved = state ? state.kind === "success" ? state.message.startsWith("Đã lưu") : isFavorite : isFavorite;
  return <div className={styles.favoriteBar}>
    <form action={action}><input type="hidden" name="chartId" value={chartId}/><input type="hidden" name="slug" value={slug}/><button className={saved ? styles.secondaryButton : styles.primaryButton} disabled={pending}>{pending ? "Đang lưu…" : saved ? "Đã lưu yêu thích · Bỏ lưu" : "Lưu Chart yêu thích"}</button></form>
    {state ? <p className={state.kind === "error" ? styles.error : styles.formStatus} role={state.kind === "error" ? "alert" : "status"}>{state.message}</p> : null}
  </div>;
}

export function LessonCommentForm({ lessonId, slug, signedIn }: { lessonId: string; slug: string; signedIn: boolean }) {
  const [state, action, pending] = useActionState(addLessonCommentAction, null);
  if (!signedIn) return <p className={styles.formStatus}><Link href={`/account/login?next=${encodeURIComponent(`/tutorials/${slug}`)}`}>Đăng nhập</Link> để gửi bình luận.</p>;
  return <form action={action} className={styles.form}>
    <input type="hidden" name="lessonId" value={lessonId}/><input type="hidden" name="slug" value={slug}/>
    <label>Bình luận<textarea name="content" minLength={2} maxLength={2000} required placeholder="Chia sẻ câu hỏi hoặc kinh nghiệm của bạn"/></label>
    <button className={styles.primaryButton} disabled={pending}>{pending ? "Đang gửi…" : "Gửi bình luận"}</button>
    <ActionMessage state={state}/>
  </form>;
}

function ActionMessage({ state }: { state: AccountActionState }) {
  return state ? <p className={state.kind === "error" ? styles.error : styles.formStatus} role={state.kind === "error" ? "alert" : "status"}>{state.message}</p> : null;
}
