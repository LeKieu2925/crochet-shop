import { Container, SimpleGrid, Text } from "@mantine/core";
import type { Product } from "@/types/catalog";
import { ProductCard } from "@/components/products/product-card";
import { SectionHeading } from "@/components/home/section-heading";
import styles from "./home-page.module.css";

type HomeProductsProps = {
  title: string;
  description: string;
  products: readonly Product[];
  error?: string;
  variant: "featured" | "new";
};

export function HomeProducts({ title, description, products, error, variant }: HomeProductsProps) {
  return (
    <section className={variant === "new" ? `${styles.section} ${styles.sectionTint}` : styles.section}>
      <Container size="xl">
        <SectionHeading
          eyebrow={variant === "featured" ? "Được yêu thích" : "Vừa ghé cửa hàng"}
          title={title}
          description={description}
          action={{ label: "Khám phá thêm", href: "/products" }}
        />
        {error ? <Text c="red">{error}</Text> : products.length ? (
          <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="lg" className={styles.productGrid}>
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </SimpleGrid>
        ) : <Text c="dimmed">Chưa có sản phẩm trong danh mục này.</Text>}
      </Container>
    </section>
  );
}
