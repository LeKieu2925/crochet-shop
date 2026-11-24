import Image from "next/image";
import Link from "next/link";
import { Container } from "@mantine/core";
import { notFound } from "next/navigation";
import { getProductImageUrls } from "@/lib/products/images";
import { getActiveProductBySlug } from "@/services/product.service";
import { AddToCartForm } from "@/app/cart/add-to-cart-form";
import styles from "@/components/products/products.module.css";

const priceFormatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export default async function ProductDetailPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const result = await getActiveProductBySlug(slug);
  if (result.error) return <main className={styles.page}><Container size="xl"><p className={styles.error}>{result.error}</p></Container></main>;
  if (!result.data) notFound();

  const product = result.data;
  const images = getProductImageUrls(product.images);
  const colors = Array.isArray(product.colors) ? product.colors.filter((color): color is string => typeof color === "string") : [];

  return (
    <main className={styles.page}>
      <Container size="xl">
        <Link href="/products" className={styles.backLink}>← Quay lại danh sách</Link>
        <article className={styles.detail}>
          <div className={styles.detailGallery}>{images.length ? images.map((image, index) => <div key={image} className={styles.detailImage}><Image src={image} alt={`${product.name} – hình ${index + 1}`} fill sizes="(max-width: 700px) 100vw, 25vw" unoptimized /></div>) : <div className={styles.detailImage}><span className={styles.imagePlaceholder}>Chưa có hình ảnh</span></div>}</div>
          <div className={styles.detailInfo}>
            <h1>{product.name}</h1>
            <p><strong>{priceFormatter.format(product.price)}</strong>{product.original_price && product.original_price > product.price ? <> <del>{priceFormatter.format(product.original_price)}</del></> : null}</p>
            <p className={product.stock > 0 ? styles.stockAvailable : styles.stockUnavailable}>{product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Sản phẩm hiện đã hết hàng."}</p>
            {product.material ? <p><strong>Chất liệu:</strong> {product.material}</p> : null}
            {colors.length ? <p><strong>Màu sắc:</strong> {colors.join(", ")}</p> : null}
            {product.description ? <p>{product.description}</p> : null}
            <AddToCartForm productId={product.id} stock={product.stock} colors={colors} />
          </div>
        </article>
      </Container>
    </main>
  );
}
