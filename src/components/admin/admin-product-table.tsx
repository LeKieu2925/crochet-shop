"use client";

import { useMemo, useState } from "react";
import { Badge, Button, Modal, NativeSelect, Stack, TextInput } from "@mantine/core";
import { ProductDeactivateForm, ProductForm } from "@/components/admin/product-form";
import type { Category, Product, ProductAttributeOption } from "@/types/catalog";
import styles from "./admin-catalog.module.css";

type SortOption = "updated" | "name-asc" | "name-desc" | "price-asc" | "price-desc" | "stock-asc" | "stock-desc";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export function AdminProductTable({ products, categories, options }: { products: Product[]; categories: Category[]; options: ProductAttributeOption[] }) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [sort, setSort] = useState<SortOption>("updated");
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const categoryNames = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories]);
  const editingProduct = products.find((product) => product.id === editingProductId) ?? null;

  const visibleProducts = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesText = !term || `${product.name} ${product.slug}`.toLocaleLowerCase().includes(term);
      const matchesCategory = !categoryId || product.category_id === categoryId;
      const matchesStatus = status === "all" || (status === "active" ? product.is_active : !product.is_active);
      return matchesText && matchesCategory && matchesStatus;
    }).sort((a, b) => {
      switch (sort) {
        case "name-asc": return a.name.localeCompare(b.name, "vi");
        case "name-desc": return b.name.localeCompare(a.name, "vi");
        case "price-asc": return Number(a.price) - Number(b.price);
        case "price-desc": return Number(b.price) - Number(a.price);
        case "stock-asc": return a.stock - b.stock;
        case "stock-desc": return b.stock - a.stock;
        default: return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }
    });
  }, [products, query, categoryId, status, sort]);

  return (
    <Stack gap="md">
      <section className={styles.toolbar} aria-label="Tìm kiếm và lọc sản phẩm">
        <TextInput label="Tìm sản phẩm" type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Tên hoặc slug" />
        <NativeSelect label="Danh mục" value={categoryId} onChange={(event) => setCategoryId(event.currentTarget.value)}>
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </NativeSelect>
        <NativeSelect label="Trạng thái" value={status} onChange={(event) => setStatus(event.currentTarget.value as typeof status)}>
            <option value="all">Tất cả</option><option value="active">Đang hiển thị</option><option value="inactive">Đã ẩn</option>
          </NativeSelect>
        <NativeSelect label="Sắp xếp" value={sort} onChange={(event) => setSort(event.currentTarget.value as SortOption)}>
            <option value="updated">Cập nhật gần đây</option>
            <option value="name-asc">Tên: A → Z</option><option value="name-desc">Tên: Z → A</option>
            <option value="price-asc">Giá: thấp đến cao</option><option value="price-desc">Giá: cao đến thấp</option>
            <option value="stock-asc">Tồn kho: thấp đến cao</option><option value="stock-desc">Tồn kho: cao đến thấp</option>
          </NativeSelect>
      </section>

      {visibleProducts.length ? <div className={styles.tableScroll} role="region" aria-label="Danh sách sản phẩm" tabIndex={0}>
        <table className={styles.table}>
          <thead><tr><th>Sản phẩm</th><th className={styles.numeric}>Giá bán</th><th>Danh mục</th><th className={styles.numeric}>Tồn kho</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>{visibleProducts.map((product) => <tr key={product.id}>
            <td className={styles.name}>{product.name}</td>
            <td className={styles.numeric}>{money.format(Number(product.price))}</td>
            <td>{categoryNames.get(product.category_id) ?? "Chưa phân loại"}</td>
            <td className={styles.numeric}>{product.stock}</td>
            <td><Badge variant="light" color={product.is_active ? "green" : "gray"}>{product.is_active ? "Hiển thị" : "Đã ẩn"}</Badge></td>
            <td><div className={styles.actions}>
              <Button size="xs" variant="light" onClick={() => setEditingProductId(product.id)}>Sửa</Button>
              {product.is_active ? <ProductDeactivateForm id={product.id} /> : null}
            </div></td>
          </tr>)}</tbody>
        </table>
      </div> : <p className={`${styles.panel} ${styles.empty}`}>{products.length ? "Không tìm thấy sản phẩm phù hợp." : "Chưa có sản phẩm."}</p>}

      <Modal opened={editingProduct !== null} onClose={() => setEditingProductId(null)} title={editingProduct ? `Sửa sản phẩm: ${editingProduct.name}` : "Sửa sản phẩm"} size="xl" centered>
        {editingProduct ? <ProductForm key={`${editingProduct.id}-${editingProduct.updated_at}`} product={editingProduct} categories={categories} options={options} /> : null}
      </Modal>
    </Stack>
  );
}
