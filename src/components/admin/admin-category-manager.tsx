"use client";

import { useMemo, useState } from "react";
import { Badge, Button, Group, Image, Modal, Pagination, Select, Stack, Table, Text, TextInput } from "@mantine/core";
import { CategoryDelete, CategoryEditor, CategoryStatus } from "@/components/admin/admin-controls";
import type { Category } from "@/types/catalog";
import styles from "@/app/admin/categories/categories.module.css";

type CategoryRow = Category & { productCount: number };
type StatusFilter = "all" | "active" | "inactive";

const pageSize = 10;
const categoryDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
function compactCategoryCode(id: string, categories: CategoryRow[]) {
  const compactId = id.replaceAll("-", "");
  let length = 8;
  while (length < compactId.length && categories.some((item) => item.id !== id && item.id.replaceAll("-", "").slice(0, length) === compactId.slice(0, length))) length += 2;
  return `DM-${compactId.slice(0, length).toUpperCase()}`;
}

export function AdminCategoryManager({ categories }: { categories: CategoryRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return categories.filter((category) => {
      const matchesName = !term || category.name.toLocaleLowerCase().includes(term);
      const matchesStatus = status === "all" || (status === "active" ? category.is_active : !category.is_active);
      return matchesName && matchesStatus;
    });
  }, [categories, query, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const rows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const editingCategory = categories.find((category) => category.id === editingId) ?? null;

  return <>
    <Stack gap="md">
      <Group className={styles.toolbar} justify="space-between" align="end" wrap="wrap">
        <TextInput className={styles.search} label="Tìm danh mục" placeholder="Nhập tên danh mục" type="search" value={query} onChange={(event) => { setQuery(event.currentTarget.value); setPage(1); }} />
        <Select className={styles.statusFilter} label="Trạng thái" value={status} onChange={(value) => { setStatus((value as StatusFilter | null) ?? "all"); setPage(1); }} data={[
          { value: "all", label: "Tất cả" }, { value: "active", label: "Đang hoạt động" }, { value: "inactive", label: "Đã ẩn" },
        ]} />
        <Button size="sm" radius="md" onClick={() => setCreateOpen(true)}>+ Thêm danh mục</Button>
      </Group>

      <Text size="sm" c="dimmed">{filtered.length} danh mục</Text>
      {rows.length ? <div className={styles.tableScroll}>
        <Table className={styles.table} striped highlightOnHover withTableBorder verticalSpacing="sm">
          <Table.Thead><Table.Tr>
            <Table.Th>Mã</Table.Th><Table.Th>Tên danh mục</Table.Th><Table.Th>Ảnh</Table.Th><Table.Th>Mô tả</Table.Th>
            <Table.Th>Sản phẩm</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Ngày tạo</Table.Th><Table.Th>Thao tác</Table.Th>
          </Table.Tr></Table.Thead>
          <Table.Tbody>{rows.map((category) => <Table.Tr key={category.id}>
            <Table.Td><Text className={styles.idCell} size="xs" title={`ID đầy đủ: ${category.id}`}>{compactCategoryCode(category.id, categories)}</Text></Table.Td>
            <Table.Td><Text fw={650} miw={120}>{category.name}</Text><Text size="xs" c="dimmed">/{category.slug}</Text></Table.Td>
            <Table.Td>{category.image_url ? <Image src={category.image_url} alt={`Ảnh ${category.name}`} w={48} h={42} fit="contain" radius="sm" fallbackSrc="/images/placeholder.svg"/> : <Text size="xs" c="dimmed">Chưa có</Text>}</Table.Td>
            <Table.Td><Text className={styles.description} size="sm">{category.description || "—"}</Text></Table.Td>
            <Table.Td>{category.productCount}</Table.Td>
            <Table.Td><Badge color={category.is_active ? "green" : "gray"} variant="light">{category.is_active ? "Đang hoạt động" : "Đã ẩn"}</Badge></Table.Td>
            <Table.Td><Text size="sm" miw={100}>{categoryDate.format(new Date(category.created_at))}</Text></Table.Td>
            <Table.Td><Group className={styles.actions} gap={6} wrap="nowrap">
              <Button size="xs" variant="light" radius="md" onClick={() => setEditingId(category.id)}>Sửa</Button>
              <CategoryStatus id={category.id} active={category.is_active} />
              <CategoryDelete id={category.id} productCount={category.productCount} />
            </Group>{category.productCount > 0 ? <Text size="xs" c="dimmed" mt={5}>Có sản phẩm · không thể xóa</Text> : null}</Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table>
      </div> : <div className={styles.empty}>Không tìm thấy danh mục phù hợp.</div>}

      {filtered.length > pageSize ? <Pagination total={pageCount} value={currentPage} onChange={setPage} withEdges /> : null}
    </Stack>

    <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Thêm danh mục" centered radius="lg">
      <CategoryEditor />
    </Modal>
    <Modal opened={editingCategory !== null} onClose={() => setEditingId(null)} title={editingCategory ? `Sửa danh mục: ${editingCategory.name}` : "Sửa danh mục"} centered radius="lg">
      {editingCategory ? <CategoryEditor key={editingCategory.id} item={editingCategory} /> : null}
    </Modal>
  </>;
}
