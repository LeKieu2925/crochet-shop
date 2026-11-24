import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/types/catalog";
import { getProductImageUrls } from "@/lib/products/images";
import styles from "./products.module.css";

const priceFormatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export function ProductCard({ product, categoryName }: { product: Product; categoryName?: string }) {
  const image = getProductImageUrls(product.images)[0];
  return (
    <article className={styles.productCard}>
      <Link href={`/products/${encodeURIComponent(product.slug)}`} className={styles.productImageLink}>
        {image ? <Image src={image} alt={product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" unoptimized className={styles.productImage} /> : <span className={styles.imagePlaceholder}>Chưa có hình ảnh</span>}
        {product.stock === 0 ? <span className={styles.stockBadge}>Hết hàng</span> : null}
      </Link>
      <div className={styles.productInfo}>
        {categoryName ? <p className={styles.categoryName}>{categoryName}</p> : null}
        <Link href={`/products/${encodeURIComponent(product.slug)}`} className={styles.productName}>{product.name}</Link>
        <div className={styles.priceRow}>
          <strong>{priceFormatter.format(product.price)}</strong>
          {product.original_price && product.original_price > product.price ? <del>{priceFormatter.format(product.original_price)}</del> : null}
        </div>
        <p className={product.stock > 0 ? styles.stockAvailable : styles.stockUnavailable}>
          {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Tạm hết hàng"}
        </p>
      </div>
    </article>
  );
}
