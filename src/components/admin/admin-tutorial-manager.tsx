"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Badge, Button, Group, Image, Modal, Pagination, Select, Stack, Table, Text, TextInput, Textarea } from "@mantine/core";
import { saveTutorialAction, setTutorialStatusAction } from "@/app/admin/actions";
import { readTutorialNotes } from "@/lib/tutorial-notes";
import type { getAdminLessons } from "@/services/admin.service";
import styles from "@/app/admin/lessons/admin-lessons.module.css";

type LessonRow = Awaited<ReturnType<typeof getAdminLessons>>["data"][number];
type Step = { title: string; content: string; imageUrl: string | null };
type Status = "DRAFT" | "PUBLISHED" | "HIDDEN";
const statusLabels: Record<Status, string> = { DRAFT: "Bản nháp", PUBLISHED: "Đã xuất bản", HIDDEN: "Đã ẩn" };
const topicOptions = ["Thú bông", "Túi xách", "Hoa len", "Quần áo", "Phụ kiện"];
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

function readSteps(value: unknown): Step[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry, index) => {
    if (typeof entry === "string") return { title: `Bước ${index + 1}`, content: entry, imageUrl: null };
    const data = entry && typeof entry === "object" && !Array.isArray(entry) ? entry as Record<string, unknown> : {};
    const image = data.imageUrl ?? data.image_url ?? data.image;
    return { title: typeof data.title === "string" ? data.title : `Bước ${index + 1}`, content: typeof data.content === "string" ? data.content : typeof data.description === "string" ? data.description : "", imageUrl: typeof image === "string" ? image : null };
  });
}

export function AdminTutorialManager({ lessons, page, pageCount, total, filters }: {
  lessons: LessonRow[]; page: number; pageCount: number; total: number;
  filters: { query: string; topic: string; status: string };
}) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<LessonRow | null>(null);
  const [previewing, setPreviewing] = useState<LessonRow | null>(null);
  return <>
    <Group justify="space-between" mb="md"><Text size="sm" c="dimmed">{total} bài hướng dẫn</Text><Button radius="md" onClick={() => setCreateOpen(true)}>+ Thêm bài hướng dẫn</Button></Group>
    {lessons.length ? <div className={styles.tableWrap}><Table.ScrollContainer minWidth={780}><Table striped highlightOnHover verticalSpacing="sm">
      <Table.Thead><Table.Tr><Table.Th>Bài hướng dẫn</Table.Th><Table.Th>Phân loại</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Lượt xem</Table.Th><Table.Th>Ngày đăng</Table.Th><Table.Th>Thao tác</Table.Th></Table.Tr></Table.Thead>
      <Table.Tbody>{lessons.map((lesson) => <Table.Tr key={lesson.id}>
        <Table.Td><Group gap="sm" wrap="nowrap"><Avatar src={lesson.thumbnail_url} radius="md" size={54} alt={lesson.title}/><Text fw={650}>{lesson.title}</Text></Group></Table.Td>
        <Table.Td>{lesson.topic}</Table.Td>
        <Table.Td><Badge color={lesson.publication_status === "PUBLISHED" ? "green" : lesson.publication_status === "HIDDEN" ? "gray" : "yellow"} variant="light">{statusLabels[lesson.publication_status]}</Badge></Table.Td>
        <Table.Td>{lesson.view_count.toLocaleString("vi-VN")}</Table.Td><Table.Td>{dateFormat.format(new Date(lesson.created_at))}</Table.Td>
        <Table.Td><Group gap="xs" wrap="nowrap"><Button size="xs" variant="light" onClick={() => setEditing(lesson)}>Sửa</Button><Button size="xs" variant="default" onClick={() => setPreviewing(lesson)}>Xem trước</Button><TutorialStatusForm id={lesson.id} status={lesson.publication_status}/></Group></Table.Td>
      </Table.Tr>)}</Table.Tbody>
    </Table></Table.ScrollContainer></div> : <div className={styles.empty}>Không có bài hướng dẫn phù hợp bộ lọc.</div>}
    {pageCount > 1 ? <Group justify="space-between" mt="md"><Text size="sm" c="dimmed">Trang {page}/{pageCount} · {total} bài</Text><Pagination total={pageCount} value={page} onChange={(next) => {
      const params = new URLSearchParams(); if (filters.query) params.set("q", filters.query); if (filters.topic) params.set("topic", filters.topic); if (filters.status) params.set("status", filters.status); params.set("page", String(next));
      router.push(`/admin/lessons?${params.toString()}`);
    }}/></Group> : null}
    <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Tạo bài hướng dẫn" size="xl" centered radius="lg"><TutorialEditor/></Modal>
    <Modal opened={editing !== null} onClose={() => setEditing(null)} title={editing ? `Chỉnh sửa: ${editing.title}` : "Chỉnh sửa bài hướng dẫn"} size="xl" centered radius="lg">{editing ? <TutorialEditor key={editing.id} lesson={editing}/> : null}</Modal>
    <Modal opened={previewing !== null} onClose={() => setPreviewing(null)} title="Xem trước bài hướng dẫn" size="lg" centered radius="lg">{previewing ? <TutorialPreview lesson={previewing}/> : null}</Modal>
  </>;
}

function TutorialStatusForm({ id, status }: { id: string; status: Status }) {
  const [state, action, pending] = useActionState(setTutorialStatusAction, null);
  const next: Status = status === "PUBLISHED" ? "HIDDEN" : status === "HIDDEN" ? "DRAFT" : "PUBLISHED";
  const label = status === "PUBLISHED" ? "Ẩn" : status === "HIDDEN" ? "Khôi phục" : "Xuất bản";
  return <form action={action} onSubmit={(event) => {
    if (next === "HIDDEN" && !window.confirm("Ẩn bài này khỏi trang khách?")) event.preventDefault();
  }}>
    <input type="hidden" name="id" value={id}/><input type="hidden" name="status" value={next}/>
    <Button type="submit" size="xs" color={next === "HIDDEN" ? "red" : "blue"} variant="light" loading={pending}>{label}</Button>
    {state ? <span className={state.kind === "error" ? styles.error : styles.success}>{state.message}</span> : null}
  </form>;
}

function TutorialEditor({ lesson }: { lesson?: LessonRow }) {
  const [state, formAction, pending] = useActionState(saveTutorialAction, null);
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [description, setDescription] = useState(lesson?.description ?? "");
  const notes = readTutorialNotes(lesson?.materials ?? null);
  const [materialsText, setMaterialsText] = useState(notes.materialsText);
  const [chartText, setChartText] = useState(notes.chartText);
  const [topic, setTopic] = useState(lesson?.topic ?? topicOptions[0]);
  const [thumbnail, setThumbnail] = useState(lesson?.thumbnail_url ?? "");
  const [steps, setSteps] = useState(() => readSteps(lesson?.steps).map((step, index) => ({ ...step, key: `step-${index}` })));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const stepsJson = JSON.stringify(steps.map(({ title: stepTitle, content, imageUrl }) => ({ title: stepTitle, content, imageUrl })));

  async function upload(file: File) {
    setUploading((value) => value + 1); setUploadError("");
    try {
      const form = new FormData(); form.set("file", file);
      const response = await fetch("/api/admin/tutorial-images", { method: "POST", body: form });
      const body = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !body.url) throw new Error(body.error ?? "Không tải được ảnh.");
      return body.url;
    } catch (error) { setUploadError(error instanceof Error ? error.message : "Không tải được ảnh."); return null; }
    finally { setUploading((value) => Math.max(0, value - 1)); }
  }
  async function uploadThumbnail(file?: File) { if (!file) return; const url = await upload(file); if (url) setThumbnail(url); }
  function updateStep(key: string, fields: Partial<Pick<(typeof steps)[number], "title" | "content" | "imageUrl">>) {
    setSteps((current) => current.map((step) => step.key === key ? { ...step, ...fields } : step));
  }
  function moveStep(index: number, offset: number) {
    setSteps((current) => { const next = [...current]; const target = index + offset; if (target < 0 || target >= next.length) return current; [next[index], next[target]] = [next[target], next[index]]; return next; });
  }

  return <>
    <form action={formAction} className={styles.editor} onSubmit={(event) => { if (uploading) { event.preventDefault(); setUploadError("Đợi ảnh tải lên xong rồi lưu bài."); } }}>
      <input type="hidden" name="id" value={lesson?.id ?? ""}/><input type="hidden" name="steps_json" value={stepsJson}/>
      <TextInput label="Tên bài hướng dẫn" name="title" value={title} onChange={(event) => setTitle(event.currentTarget.value)} maxLength={200} required/>
      <Select label="Phân loại" name="topic" data={topicOptions.includes(topic) ? topicOptions : [...topicOptions, topic]} value={topic} onChange={(value) => setTopic(value ?? topicOptions[0])} required/>
      <Textarea className={styles.fullRow} label="Mô tả" name="description" value={description} onChange={(event) => setDescription(event.currentTarget.value)} maxLength={5000} autosize minRows={2} maxRows={4}/>
      <Textarea className={styles.fullRow} label="Nguyên liệu" name="materials_text" value={materialsText} onChange={(event) => setMaterialsText(event.currentTarget.value)} maxLength={5000} autosize minRows={3} maxRows={8}/>
      <Textarea className={styles.fullRow} label="Chart len" name="chart_text" value={chartText} onChange={(event) => setChartText(event.currentTarget.value)} maxLength={20000} autosize minRows={4} maxRows={12}/>
      <section className={`${styles.mediaField} ${styles.fullRow}`}>
        <Text fw={600}>Hình ảnh</Text>
        <input type="hidden" name="thumbnail_url" value={thumbnail}/>
        <Group><input type="file" aria-label="Tải hình ảnh bài hướng dẫn" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading > 0 || pending} onChange={(event) => { void uploadThumbnail(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }}/>{thumbnail ? <Button type="button" size="xs" variant="subtle" disabled={uploading > 0 || pending} onClick={() => setThumbnail("")}>Bỏ ảnh</Button> : null}</Group>
        {thumbnail ? <Image src={thumbnail} alt="Ảnh đại diện xem trước" h={150} fit="contain" radius="md" fallbackSrc="/images/placeholder.svg"/> : null}
      </section>
      <section className={styles.fullRow}>
        <Group justify="space-between" mb="sm"><Text fw={700}>Các bước thực hiện</Text><Button type="button" size="xs" variant="light" onClick={() => setSteps((current) => [...current, { key: crypto.randomUUID(), title: "", content: "", imageUrl: null }])}>+ Thêm bước</Button></Group>
        <Stack gap="sm">{steps.map((step, index) => <article className={styles.stepEditor} key={step.key}>
          <Group justify="space-between"><Text fw={650}>Bước {index + 1}</Text><Group gap="xs"><Button type="button" size="compact-xs" variant="default" disabled={index === 0} onClick={() => moveStep(index, -1)}>↑</Button><Button type="button" size="compact-xs" variant="default" disabled={index === steps.length - 1} onClick={() => moveStep(index, 1)}>↓</Button><Button type="button" size="compact-xs" color="red" variant="light" onClick={() => setSteps((current) => current.filter((item) => item.key !== step.key))}>Xóa bước</Button></Group></Group>
          <TextInput label="Tiêu đề bước" value={step.title} onChange={(event) => updateStep(step.key, { title: event.currentTarget.value })} maxLength={160}/>
          <Textarea label="Hướng dẫn" value={step.content} onChange={(event) => updateStep(step.key, { content: event.currentTarget.value })} maxLength={5000} autosize minRows={3} maxRows={10}/>
          {step.imageUrl ? <Image src={step.imageUrl} alt={`Ảnh bước ${index + 1}`} h={120} fit="contain" radius="sm" fallbackSrc="/images/placeholder.svg"/> : null}
        </article>)}</Stack>
      </section>
      {uploadError ? <Text className={styles.fullRow} c="red" role="alert">{uploadError}</Text> : null}
      <Group className={styles.fullRow} justify="space-between"><Button type="button" variant="default" onClick={() => setPreviewOpen(true)}>Xem trước</Button><Button type="submit" loading={pending || uploading > 0} disabled={pending || uploading > 0}>{pending ? "Đang lưu…" : lesson ? "Lưu thay đổi" : "Tạo bài hướng dẫn"}</Button></Group>
      {state ? <Text className={styles.fullRow} c={state.kind === "error" ? "red" : "green"} role="status">{state.message}</Text> : null}
    </form>
    <Modal opened={previewOpen} onClose={() => setPreviewOpen(false)} title="Xem trước bài hướng dẫn" size="lg" centered>
      <TutorialDraftPreview title={title} description={description} thumbnail={thumbnail} topic={topic} steps={steps} materialsText={materialsText} chartText={chartText}/>
    </Modal>
  </>;
}

function TutorialDraftPreview({ title, description, thumbnail, topic, steps, materialsText, chartText }: { title: string; description: string; thumbnail: string; topic: string; steps: Array<Step & { key: string }>; materialsText: string; chartText: string }) {
  return <Stack>
    <Text size="sm" c="dimmed">{topic}</Text>
    <Text fw={800} size="xl">{title || "Tiêu đề bài hướng dẫn"}</Text>
    <Text>{description || "Mô tả ngắn sẽ hiển thị ở đây."}</Text>
    {thumbnail ? <Image src={thumbnail} alt="Ảnh bài hướng dẫn" mah={260} fit="contain" radius="md" fallbackSrc="/images/placeholder.svg"/> : null}
    {materialsText ? <div><Text fw={700}>Nguyên liệu</Text><Text style={{ whiteSpace: "pre-wrap" }}>{materialsText}</Text></div> : null}
    {chartText ? <div><Text fw={700}>Chart len</Text><Text ff="monospace" style={{ whiteSpace: "pre-wrap" }}>{chartText}</Text></div> : null}
    <Text fw={700}>Các bước</Text>
    {steps.map((step, index) => <div className={styles.previewStep} key={step.key}><Text fw={600}>{step.title || `Bước ${index + 1}`}</Text><Text size="sm" style={{ whiteSpace: "pre-wrap" }}>{step.content}</Text>{step.imageUrl ? <Image src={step.imageUrl} alt={`Minh họa bước ${index + 1}`} mah={160} fit="contain" mt="xs" fallbackSrc="/images/placeholder.svg"/> : null}</div>)}
  </Stack>;
}

function TutorialPreview({ lesson }: { lesson: LessonRow }) {
  const { materialsText, chartText } = readTutorialNotes(lesson.materials);
  const steps = readSteps(lesson.steps).map((step, index) => ({ ...step, key: `preview-${index}` }));
  return <TutorialDraftPreview title={lesson.title} description={lesson.description ?? ""} thumbnail={lesson.thumbnail_url ?? ""} topic={lesson.topic ?? ""} steps={steps} materialsText={materialsText} chartText={chartText}/>;
}
