"use client";

import { useMemo, useState } from "react";
import { Badge, Button, Group, Image, Modal, Pagination, Select, Stack, Table, Text, TextInput } from "@mantine/core";
import { CategoryDelete, CategoryEditor, CategoryStatus } from "@/components/admin/admin-controls";
import type { Category } from "@/types/catalog";
import styles from "./admin-catalog.module.css";

type CategoryRow = Category & { productCount: number };
type StatusFilter = "all" | "active" | "inactive";

const pageSize = 10;
const categoryDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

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
    <header className={styles.header}>
      <h1>Quản lý danh mục</h1>
      <Button onClick={() => setCreateOpen(true)}>Thêm danh mục</Button>
    </header>
    <Stack gap="md">
      <section className={`${styles.toolbar} ${styles.categoryToolbar}`} aria-label="Tìm kiếm và lọc danh mục">
        <TextInput label="Tìm danh mục" placeholder="Tên danh mục" type="search" value={query} onChange={(event) => { setQuery(event.currentTarget.value); setPage(1); }} />
        <Select label="Trạng thái" value={status} onChange={(value) => { setStatus((value as StatusFilter | null) ?? "all"); setPage(1); }} data={[
          { value: "all", label: "Tất cả" }, { value: "active", label: "Hiển thị" }, { value: "inactive", label: "Đã ẩn" },
        ]} />
      </section>

      {rows.length ? <div className={styles.tableScroll} role="region" aria-label="Danh sách danh mục" tabIndex={0}>
        <Table className={styles.table}>
          <Table.Thead><Table.Tr>
            <Table.Th>Danh mục</Table.Th><Table.Th className={styles.numeric}>Sản phẩm</Table.Th>
            <Table.Th>Trạng thái</Table.Th><Table.Th>Ngày tạo</Table.Th><Table.Th>Thao tác</Table.Th>
          </Table.Tr></Table.Thead>
          <Table.Tbody>{rows.map((category) => <Table.Tr key={category.id}>
            <Table.Td>
              <Group gap="sm" wrap="nowrap">
                <Image src={category.image_url || "/images/placeholder.svg"} alt="" w={44} h={44} fit="cover" radius="sm" fallbackSrc="/images/placeholder.svg" />
                <span className={styles.name}>{category.name}</span>
              </Group>
            </Table.Td>
            <Table.Td className={styles.numeric}>{category.productCount}</Table.Td>
            <Table.Td><Badge color={category.is_active ? "green" : "gray"} variant="light">{category.is_active ? "Hiển thị" : "Đã ẩn"}</Badge></Table.Td>
            <Table.Td><Text size="sm" miw={100}>{categoryDate.format(new Date(category.created_at))}</Text></Table.Td>
            <Table.Td><div className={styles.actions}>
              <Button size="xs" variant="light" radius="md" onClick={() => setEditingId(category.id)}>Sửa</Button>
              <CategoryStatus id={category.id} active={category.is_active} />
              <CategoryDelete id={category.id} productCount={category.productCount} />
            </div></Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table>
      </div> : <p className={`${styles.panel} ${styles.empty}`}>{categories.length ? "Không tìm thấy danh mục phù hợp." : "Chưa có danh mục."}</p>}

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
