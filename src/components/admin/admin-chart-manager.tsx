"use client";

import { useActionState, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Group, Image, Modal, Pagination, Stack, Table, Text, TextInput, Textarea } from "@mantine/core";
import { createClient } from "@/lib/supabase/client";
import type { getAdminCharts } from "@/services/admin.service";
import { deleteChartAction, saveChartAction, setChartPublishedAction } from "@/app/admin/charts/actions";
import { formatChartText } from "@/lib/chart-text";
import styles from "@/app/admin/charts/admin-charts.module.css";

type ChartRow = Awaited<ReturnType<typeof getAdminCharts>>["data"][number];
const levelLabels: Record<string, string> = { BEGINNER: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" };
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export function AdminChartManager({ result, filters }: { result: Awaited<ReturnType<typeof getAdminCharts>>; filters: { query: string; theme: string; level: string; status: string; sort: string } }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false), [editing, setEditing] = useState<ChartRow | null>(null), [preview, setPreview] = useState<ChartRow | null>(null);
  function changePage(page: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key === "query" ? "q" : key, value);
    params.set("page", String(page)); router.push(`/admin/charts?${params.toString()}`);
  }
  return <>
    <Group justify="space-between" mb="md"><Text size="sm" c="dimmed">{result.total} chart · Trang {result.page}/{result.pageCount}</Text><Button radius="md" onClick={() => setCreating(true)}>+ Thêm chart</Button></Group>
    {result.data.length ? <div className={styles.tableWrap}><Table.ScrollContainer minWidth={1120}><Table striped highlightOnHover verticalSpacing="sm">
      <Table.Thead><Table.Tr><Table.Th>Chart</Table.Th><Table.Th>Chủ đề</Table.Th><Table.Th>Mức độ</Table.Th><Table.Th>Lượt xem</Table.Th><Table.Th>Yêu thích</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Ngày đăng</Table.Th><Table.Th>Thao tác</Table.Th></Table.Tr></Table.Thead>
      <Table.Tbody>{result.data.map((chart) => <Table.Tr key={chart.id}>
        <Table.Td><Group wrap="nowrap" gap="sm"><Image src={chart.image_url} alt={chart.title} w={58} h={58} fit="contain" radius="sm" fallbackSrc="/images/placeholder.svg"/><div><Text fw={650}>{chart.title}</Text><Text size="xs" c="dimmed">/{chart.slug} · {chart.gallery.length} ảnh</Text></div></Group></Table.Td>
        <Table.Td>{chart.theme}</Table.Td><Table.Td>{levelLabels[chart.level]}</Table.Td><Table.Td>{Number(chart.view_count).toLocaleString("vi-VN")}</Table.Td><Table.Td>{chart.favoriteCount.toLocaleString("vi-VN")}</Table.Td>
        <Table.Td><Badge color={chart.is_published ? "green" : "gray"} variant="light">{chart.is_published ? "Đã xuất bản" : "Đang ẩn"}</Badge></Table.Td><Table.Td>{dateFormat.format(new Date(chart.created_at))}</Table.Td>
        <Table.Td><Group gap="xs" wrap="nowrap"><Button size="xs" variant="light" onClick={() => setEditing(chart)}>Sửa</Button><Button size="xs" variant="default" onClick={() => setPreview(chart)}>Xem</Button><ChartPublish chart={chart}/><ChartDelete id={chart.id} title={chart.title}/></Group></Table.Td>
      </Table.Tr>)}</Table.Tbody>
    </Table></Table.ScrollContainer></div> : <div className={styles.empty}>Chưa có chart phù hợp. Hãy thêm chart hoặc điều chỉnh bộ lọc.</div>}
    {result.pageCount > 1 ? <Group justify="space-between" mt="md"><Text size="sm" c="dimmed">{result.total} mẫu chart</Text><Pagination total={result.pageCount} value={result.page} onChange={changePage}/></Group> : null}
    <Modal opened={creating} onClose={() => setCreating(false)} title="Thêm chart móc len" size="lg" centered radius="lg"><ChartEditor key="new"/></Modal>
    <Modal opened={editing !== null} onClose={() => setEditing(null)} title={editing ? `Chỉnh sửa: ${editing.title}` : "Chỉnh sửa chart"} size="lg" centered radius="lg">{editing ? <ChartEditor key={editing.id} chart={editing}/> : null}</Modal>
    <Modal opened={preview !== null} onClose={() => setPreview(null)} title="Xem trước chart" size="lg" centered radius="lg">{preview ? <ChartPreview chart={preview}/> : null}</Modal>
  </>;
}

function ChartEditor({ chart }: { chart?: ChartRow }) {
  const [state, action, pending] = useActionState(saveChartAction, null);
  const coverId = useId();
  const [title, setTitle] = useState(chart?.title ?? "");
  const [materials, setMaterials] = useState(formatChartText(chart?.materials));
  const [instructions, setInstructions] = useState(formatChartText(chart?.instructions));
  const [image, setImage] = useState<{ url: string; path: string }>();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const imageUrl = image?.url ?? chart?.image_url;
  const created = !chart && state?.kind === "success";

  async function upload(file: File) {
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size < 1 || file.size > 10 * 1024 * 1024) {
      setUploadError("Chọn JPEG, PNG, WebP hoặc GIF tối đa 10 MB.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const response = await fetch("/api/admin/charts/upload-url", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "image", size: file.size, contentType: file.type }),
      });
      const data = await response.json().catch(() => ({})) as { path?: string; token?: string; url?: string; bucket?: string; error?: string };
      if (!response.ok || !data.path || !data.token || !data.url || !data.bucket) throw new Error(data.error ?? "Không tạo được URL tải ảnh.");
      const { error } = await createClient().storage.from(data.bucket).uploadToSignedUrl(data.path, data.token, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      setImage({ url: data.url, path: data.path });
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Không tải được ảnh.");
    } finally {
      setUploading(false);
    }
  }

  return <form className={styles.editor} action={action} onSubmit={(event) => { if (uploading || pending || created) event.preventDefault(); }}>
    <input type="hidden" name="id" value={chart?.id ?? ""}/>
    <input type="hidden" name="image_path" value={image?.path ?? ""}/>
    <input type="hidden" name="image_url" value={image?.url ?? ""}/>
    <TextInput label="Tên chart" name="title" value={title} onChange={(event) => setTitle(event.currentTarget.value)} maxLength={200} required/>
    <Stack gap="xs">
      <Text component="label" htmlFor={coverId} fw={600}>Hình ảnh</Text>
      <input id={coverId} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading || pending || created} onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void upload(file);
      }}/>
      {imageUrl ? <Image src={imageUrl} alt="Xem trước hình chart" mah={200} fit="contain" fallbackSrc="/images/placeholder.svg"/> : null}
    </Stack>
    <Textarea label="Nguyên liệu" name="materials" value={materials} onChange={(event) => setMaterials(event.currentTarget.value)} autosize minRows={3} maxRows={8} maxLength={10000}/>
    <Textarea label="Nội dung chart" name="instructions" value={instructions} onChange={(event) => setInstructions(event.currentTarget.value)} autosize minRows={5} maxRows={12} maxLength={30000}/>
    {uploadError ? <Text c="red" role="alert">{uploadError}</Text> : null}
    {state ? <Text c={state.kind === "error" ? "red" : "green"} role="status">{state.message}</Text> : null}
    <Group justify="end"><Button type="submit" loading={pending || uploading} disabled={!imageUrl || pending || uploading || created}>{chart ? "Lưu thay đổi" : "Lưu bản nháp"}</Button></Group>
  </form>;
}

function ChartPublish({ chart }: { chart: ChartRow }) {
  const [state, action, pending] = useActionState(setChartPublishedAction, null);
  return <form action={action}>
    <input type="hidden" name="id" value={chart.id}/>
    <input type="hidden" name="published" value={String(!chart.is_published)}/>
    <Button type="submit" size="xs" variant="light" loading={pending}>{chart.is_published ? "Ẩn" : "Xuất bản"}</Button>
    {state?.kind === "error" ? <Text size="xs" c="red" role="alert">{state.message}</Text> : null}
  </form>;
}

function ChartDelete({ id, title }: { id: string; title: string }) {
  const [state, action, pending] = useActionState(deleteChartAction, null);
  return <form action={action} onSubmit={(event) => { if (!window.confirm(`Xóa chart “${title}”? Các liên kết yêu thích và bài học của chart này cũng sẽ được xóa.`)) event.preventDefault(); }}><input type="hidden" name="id" value={id}/><Button type="submit" size="xs" variant="light" color="red" loading={pending}>Xóa</Button>{state ? <Text size="xs" c={state.kind === "error" ? "red" : "green"} role="status">{state.message}</Text> : null}</form>;
}

function ChartPreview({ chart }: { chart: ChartRow }) {
  const gallery = chart.gallery.length ? chart.gallery : [{ image_url: chart.image_url, alt_text: chart.title }];
  return <Stack><Text fw={750} size="lg">{chart.title}</Text><Text size="sm" c="dimmed">{chart.theme} · {levelLabels[chart.level]}</Text>{chart.description ? <Text>{chart.description}</Text> : null}<div className={styles.previewGrid}>{gallery.map((image, index) => <Image key={index} src={image.image_url} alt={image.alt_text ?? chart.title} fit="contain" h={300} radius="md" fallbackSrc="/images/placeholder.svg"/>)}</div>{chart.materials ? <Text style={{ whiteSpace: "pre-wrap" }}>{formatChartText(chart.materials)}</Text> : null}{chart.instructions ? <Text style={{ whiteSpace: "pre-wrap" }}>{formatChartText(chart.instructions)}</Text> : null}{chart.pdf_url ? <><Text fw={650}>Tài liệu PDF</Text><iframe className={styles.pdfFrame} src={chart.pdf_url} title={`PDF ${chart.title}`}/></> : null}</Stack>;
}
