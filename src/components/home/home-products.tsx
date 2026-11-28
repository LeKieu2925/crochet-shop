import { Container, SimpleGrid, Text } from "@mantine/core";
import type { Product } from "@/types/catalog";
import { ProductCard } from "@/components/products/product-card";
import { ProductCardSkeleton } from "@/components/layout/catalog-skeleton";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import { SectionHeading } from "@/components/home/section-heading";
import styles from "./home-page.module.css";

type HomeProductsProps = {
  title: string;
  products?: readonly Product[];
  error?: string;
  variant: "featured" | "new";
};

export function HomeProducts({ title, products, error, variant }: HomeProductsProps) {
  return (
    <section className={variant === "new" ? `${styles.section} ${styles.sectionTint}` : styles.section}>
      <Container size="xl">
        <SectionHeading
          title={title}
          action={{ label: "Xem tất cả", href: "/products" }}
        />
        {error ? <div role="alert"><Text c="red">{error}</Text><RetryDataButton /></div> :
        !products ? <SimpleGrid cols={{ base: 1, xs: 2, md: 3, xl: 4 }} spacing="md" role="status" aria-label="Đang tải sản phẩm">
          {Array.from({ length: 3 }, (_, index) => <ProductCardSkeleton key={index} category={false} />)}
        </SimpleGrid> : products.length ? (
          <SimpleGrid cols={{ base: 1, xs: 2, md: 3, xl: 4 }} spacing="md">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </SimpleGrid>
        ) : <Text c="dimmed">Chưa có sản phẩm trong danh mục này.</Text>}
      </Container>
    </section>
  );
}
