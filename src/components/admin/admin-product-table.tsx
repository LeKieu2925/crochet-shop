"use client";

import { useMemo, useState } from "react";
import { Button, Modal } from "@mantine/core";
import { ProductDeactivateForm, ProductForm } from "@/components/admin/product-form";
import type { Category, Product, ProductAttributeOption } from "@/types/catalog";
import styles from "@/app/admin/products/products-admin.module.css";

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
    <>
      <section className={styles.toolbar} aria-label="Tìm kiếm và lọc sản phẩm">
        <label className={styles.control}>Tìm sản phẩm
          <input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Tên sản phẩm hoặc slug" />
        </label>
        <label className={styles.control}>Danh mục
          <select value={categoryId} onChange={(event) => setCategoryId(event.currentTarget.value)}>
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className={styles.control}>Trạng thái
          <select value={status} onChange={(event) => setStatus(event.currentTarget.value as typeof status)}>
            <option value="all">Tất cả</option><option value="active">Đang hiển thị</option><option value="inactive">Đã ẩn</option>
          </select>
        </label>
        <label className={styles.control}>Sắp xếp
          <select value={sort} onChange={(event) => setSort(event.currentTarget.value as SortOption)}>
            <option value="updated">Cập nhật gần đây</option>
            <option value="name-asc">Tên: A → Z</option><option value="name-desc">Tên: Z → A</option>
            <option value="price-asc">Giá: thấp đến cao</option><option value="price-desc">Giá: cao đến thấp</option>
            <option value="stock-asc">Tồn kho: thấp đến cao</option><option value="stock-desc">Tồn kho: cao đến thấp</option>
          </select>
        </label>
        <p className={styles.resultCount}>Hiển thị {visibleProducts.length} / {products.length} sản phẩm</p>
      </section>

      {visibleProducts.length ? <div className={styles.tableScroll}>
        <table className={styles.productTable}>
          <thead><tr><th>Sản phẩm</th><th>Giá bán</th><th>Danh mục</th><th>Số lượng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>{visibleProducts.map((product) => <tr key={product.id}>
            <td><strong>{product.name}</strong><small>{product.slug}</small></td>
            <td>{money.format(Number(product.price))}</td>
            <td>{categoryNames.get(product.category_id) ?? "Chưa phân loại"}</td>
            <td>{product.stock}</td>
            <td><span className={product.is_active ? styles.activeStatus : styles.inactiveStatus}>{product.is_active ? "Đang hiển thị" : "Đã ẩn"}</span></td>
            <td><div className={styles.rowActions}>
              <Button size="xs" variant="light" onClick={() => setEditingProductId(product.id)}>Sửa</Button>
              {product.is_active ? <ProductDeactivateForm id={product.id} /> : <span className={styles.hiddenNote}>Đã ẩn</span>}
            </div></td>
          </tr>)}</tbody>
        </table>
      </div> : <p className={styles.emptyState}>Không tìm thấy sản phẩm phù hợp.</p>}

      <Modal opened={editingProduct !== null} onClose={() => setEditingProductId(null)} title={editingProduct ? `Sửa sản phẩm: ${editingProduct.name}` : "Sửa sản phẩm"} size="xl" centered>
        {editingProduct ? <ProductForm key={`${editingProduct.id}-${editingProduct.updated_at}`} product={editingProduct} categories={categories} options={options} /> : null}
      </Modal>
    </>
  );
}
