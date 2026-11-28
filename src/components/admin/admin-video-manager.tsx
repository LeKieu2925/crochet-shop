"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Badge, Button, Group, Image, Modal, Pagination, Radio, Select, Stack, Table, Text, TextInput, Textarea } from "@mantine/core";
import { uploadTutorialVideo } from "@/lib/upload-tutorial-video";
import type { getAdminTutorialVideos } from "@/services/admin.service";
import styles from "@/app/admin/videos/admin-videos.module.css";
import { deleteTutorialVideoAction, saveTutorialVideoAction } from "@/app/admin/videos/actions";

type VideoRow = Awaited<ReturnType<typeof getAdminTutorialVideos>>["data"][number];
type Status = "DRAFT" | "PUBLISHED" | "HIDDEN";
type Source = "YOUTUBE" | "SUPABASE";
const topics = ["Thú bông", "Túi xách", "Hoa len", "Quần áo", "Phụ kiện"];
const levels = [{ value: "BEGINNER", label: "Cơ bản" }, { value: "INTERMEDIATE", label: "Trung cấp" }, { value: "ADVANCED", label: "Nâng cao" }];
const statusLabels: Record<Status, string> = { DRAFT: "Bản nháp", PUBLISHED: "Đã xuất bản", HIDDEN: "Đã ẩn" };
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export function AdminVideoManager({ videos, page, pageCount, total, filters, uploadLimitMb }: {
  videos: VideoRow[]; page: number; pageCount: number; total: number; uploadLimitMb: number;
  filters: { query: string; topic: string; level: string; status: string };
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VideoRow | null>(null);
  const [preview, setPreview] = useState<VideoRow | null>(null);
  return <>
    <Group justify="space-between" mb="md"><Text size="sm" c="dimmed">{total} video hướng dẫn</Text><Button radius="md" onClick={() => setCreating(true)}>+ Thêm video</Button></Group>
    {videos.length ? <div className={styles.tableWrap}><Table.ScrollContainer minWidth={1080}><Table striped highlightOnHover verticalSpacing="sm">
      <Table.Thead><Table.Tr><Table.Th>Video</Table.Th><Table.Th>Chủ đề</Table.Th><Table.Th>Cấp độ</Table.Th><Table.Th>Nguồn</Table.Th><Table.Th>Thời lượng</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Ngày đăng</Table.Th><Table.Th>Thao tác</Table.Th></Table.Tr></Table.Thead>
      <Table.Tbody>{videos.map((video) => <Table.Tr key={video.id}>
        <Table.Td><Group wrap="nowrap" gap="sm"><Avatar src={video.thumbnail_url} radius="md" size={64} alt={video.title}/><div><Text fw={650}>{video.title}</Text><Text size="xs" c="dimmed" lineClamp={1}>{video.lesson?.title ?? "Chưa liên kết bài hướng dẫn"}</Text></div></Group></Table.Td>
        <Table.Td>{video.topic}</Table.Td><Table.Td>{levels.find((item) => item.value === video.level)?.label}</Table.Td>
        <Table.Td><Badge variant="light" color={video.source_type === "YOUTUBE" ? "red" : "blue"}>{video.source_type === "YOUTUBE" ? "YouTube" : "Supabase Storage"}</Badge></Table.Td>
        <Table.Td>{formatDuration(video.duration_seconds)}</Table.Td>
        <Table.Td><Badge variant="light" color={video.publication_status === "PUBLISHED" ? "green" : video.publication_status === "HIDDEN" ? "gray" : "yellow"}>{statusLabels[video.publication_status]}</Badge></Table.Td>
        <Table.Td>{dateFormat.format(new Date(video.created_at))}</Table.Td>
        <Table.Td><Group gap="xs" wrap="nowrap"><Button size="xs" variant="light" onClick={() => setEditing(video)}>Sửa</Button><Button size="xs" variant="default" onClick={() => setPreview(video)}>Xem</Button><VideoDelete id={video.id} title={video.title}/></Group></Table.Td>
      </Table.Tr>)}</Table.Tbody>
    </Table></Table.ScrollContainer></div> : <div className={styles.empty}>Chưa có video phù hợp với bộ lọc.</div>}
    {pageCount > 1 ? <Group justify="space-between" mt="md"><Text size="sm" c="dimmed">Trang {page}/{pageCount}</Text><Pagination total={pageCount} value={page} onChange={(next) => {
      const params = new URLSearchParams(); if (filters.query) params.set("q", filters.query); if (filters.topic) params.set("topic", filters.topic); if (filters.level) params.set("level", filters.level); if (filters.status) params.set("status", filters.status); params.set("page", String(next)); router.push(`/admin/videos?${params.toString()}`);
    }}/></Group> : null}
    <Modal opened={creating} onClose={() => setCreating(false)} title="Thêm video hướng dẫn" size="xl" centered radius="lg"><VideoEditor uploadLimitMb={uploadLimitMb}/></Modal>
    <Modal opened={editing !== null} onClose={() => setEditing(null)} title={editing ? `Sửa: ${editing.title}` : "Sửa video"} size="xl" centered radius="lg">{editing ? <VideoEditor key={editing.id} video={editing} uploadLimitMb={uploadLimitMb}/>: null}</Modal>
    <Modal opened={preview !== null} onClose={() => setPreview(null)} title="Xem trước video" size="lg" centered radius="lg">{preview ? <VideoPreview video={preview}/> : null}</Modal>
  </>;
}

function VideoEditor({ video, uploadLimitMb }: { video?: VideoRow; uploadLimitMb: number }) {
  const [state, action, pending] = useActionState(saveTutorialVideoAction, null);
  const [source, setSource] = useState<Source>(video?.source_type ?? "SUPABASE");
  const [videoUrl, setVideoUrl] = useState(video?.video_url ?? "");
  const [storageKey, setStorageKey] = useState(video?.storage_key ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [duration, setDuration] = useState(video?.duration_seconds ? String(video.duration_seconds) : "");

  async function uploadVideo(file?: File) {
    if (!file) return;
    if (uploading || pending) return;
    if (file.size > uploadLimitMb * 1024 * 1024) {
      setUploadError(`Tệp vượt giới hạn ${uploadLimitMb} MB. Hãy nén video hoặc chọn “Dán link YouTube”.`);
      return;
    }
    const typeFromName = /\.mp4$/i.test(file.name) ? "video/mp4" : /\.webm$/i.test(file.name) ? "video/webm" : "";
    const contentType = !file.type || file.type === "application/octet-stream" ? typeFromName : file.type;
    setUploading(true); setUploadError(""); setUploadProgress(0);
    const localPreviewUrl = URL.createObjectURL(file);
    const metadataReader = document.createElement("video");
    metadataReader.preload = "metadata";
    metadataReader.onloadedmetadata = () => {
      URL.revokeObjectURL(localPreviewUrl);
    };
    metadataReader.onerror = () => URL.revokeObjectURL(localPreviewUrl);
    metadataReader.src = localPreviewUrl;
    try {
      const uploaded = await uploadTutorialVideo(file, contentType, setUploadProgress);
      const seconds = Math.round(metadataReader.duration);
      setDuration(seconds >= 1 && seconds <= 86400 ? String(seconds) : "");
      setVideoUrl(uploaded.url); setStorageKey(uploaded.path); setSource("SUPABASE");
    } catch (error) { setUploadError(error instanceof Error ? error.message : "Không tải được video lên Supabase Storage."); }
    finally { setUploading(false); }
  }

  function changeSource(next: string) {
    if (next !== "SUPABASE" && next !== "YOUTUBE") return;
    if (next !== source) { setVideoUrl(""); setStorageKey(""); setUploadError(""); }
    setSource(next);
  }

  return <form action={action} className={styles.editor} onSubmit={(event) => { if (uploading) { event.preventDefault(); setUploadError("Đợi video tải lên xong rồi lưu."); } }}>
    <input type="hidden" name="id" value={video?.id ?? ""}/><input type="hidden" name="source_type" value={source}/><input type="hidden" name="video_url" value={videoUrl}/><input type="hidden" name="storage_key" value={storageKey}/>
    <TextInput label="Tiêu đề" name="title" defaultValue={video?.title ?? ""} maxLength={200} required/>
    <Textarea className={styles.fullRow} label="Mô tả" name="description" defaultValue={video?.description ?? ""} maxLength={5000} autosize minRows={2} maxRows={5}/>
    <Select label="Chủ đề" name="topic" data={topics} defaultValue={video?.topic ?? topics[0]} required/>
    <Select label="Mức độ khó" name="level" data={levels} defaultValue={video?.level ?? "BEGINNER"} required/>
    <TextInput label="Thời lượng (giây)" type="number" name="duration_seconds" min={1} max={86400} value={duration} onChange={(event) => setDuration(event.currentTarget.value)} placeholder="Ví dụ: 420" description="Có thể để trống nếu chưa biết."/>
    <Select label="Trạng thái" name="status" data={[{ value: "DRAFT", label: "Bản nháp" }, { value: "PUBLISHED", label: "Đã xuất bản" }, { value: "HIDDEN", label: "Đã ẩn" }]} defaultValue={video?.publication_status ?? "DRAFT"}/>
    <Radio.Group className={styles.fullRow} label="Nguồn video" value={source} onChange={changeSource}>
      <Group mt="xs">
        <Radio value="SUPABASE" label="Tải video từ máy" disabled={uploading || pending}/>
        <Radio value="YOUTUBE" label="Dán link YouTube" disabled={uploading || pending}/>
      </Group>
    </Radio.Group>
    {source === "YOUTUBE" ? <TextInput className={styles.fullRow} label="Đường dẫn YouTube" value={videoUrl} onChange={(event) => setVideoUrl(event.currentTarget.value)} placeholder="https://www.youtube.com/watch?v=..." required/> : <section className={`${styles.fullRow} ${styles.uploadBox}`}><Text fw={650}>Chọn tệp video MP4 hoặc WebM</Text><input type="file" aria-label="Chọn tệp video" accept=".mp4,.webm,video/mp4,video/webm" disabled={uploading || pending} onChange={(event) => { void uploadVideo(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }}/>{uploading ? <Text size="xs" role="status">Đang tải video lên… {uploadProgress}%</Text> : videoUrl ? <Text size="xs" c="dimmed" lineClamp={1}>Đã tải lên: {videoUrl}</Text> : <Text size="xs" c="dimmed">Tối đa {uploadLimitMb} MB mỗi video.</Text>}</section>}
    {uploadError ? <Text className={styles.fullRow} c="red" role="alert">{uploadError}</Text> : null}
    {state ? <Text className={styles.fullRow} c={state.kind === "error" ? "red" : "green"} role="status">{state.message}</Text> : null}
    <Group className={styles.fullRow} justify="end"><Button type="submit" loading={pending || uploading} disabled={pending || uploading}>{pending ? "Đang lưu…" : video ? "Lưu thay đổi" : "Thêm video"}</Button></Group>
  </form>;
}

function VideoDelete({ id, title }: { id: string; title: string }) {
  const [state, action, pending] = useActionState(deleteTutorialVideoAction, null);
  return <form action={action} onSubmit={(event) => { if (!window.confirm(`Xóa video “${title}”? Tệp Supabase Storage cũng sẽ bị xóa.`)) event.preventDefault(); }}>
    <input type="hidden" name="id" value={id}/><Button type="submit" size="xs" variant="light" color="red" loading={pending}>Xóa</Button>
    {state ? <Text size="xs" c={state.kind === "error" ? "red" : "green"} role="status">{state.message}</Text> : null}
  </form>;
}

function VideoPreview({ video }: { video: VideoRow }) {
  return <Stack>
    {video.thumbnail_url ? <Image className={styles.previewImage} src={video.thumbnail_url} alt={video.title} fit="contain" fallbackSrc="/images/placeholder.svg"/> : null}
    <Text fw={750} size="lg">{video.title}</Text>
    {video.description ? <Text size="sm" c="dimmed">{video.description}</Text> : null}
    {video.source_type === "YOUTUBE" ? <div className={styles.player}><iframe src={video.video_url} title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/></div> : <video className={styles.previewVideo} src={video.video_url} controls preload="metadata"/>}
  </Stack>;
}

function formatDuration(seconds: number | null) {
  if (!seconds) return "—";
  const minutes = Math.floor(seconds / 60), remaining = seconds % 60;
  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}
