import Link from "next/link";
import { Container, SimpleGrid, Skeleton, Text, Title } from "@mantine/core";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import type { Category } from "@/types/catalog";
import { SectionHeading } from "@/components/home/section-heading";
import { StoreImage } from "@/components/layout/store-image";
import { isSafeMediaUrl } from "@/services/learning.service";
import styles from "./home-page.module.css";

export function HomeCategories({ categories, error }: { categories?: Category[]; error?: string }) {
  return (
    <section className={styles.section} aria-label="Danh mục sản phẩm">
      <Container size="xl">
        <SectionHeading
          title="Danh mục sản phẩm"
          action={{ label: "Xem sản phẩm", href: "/products" }}
        />
        {error ? <div role="alert"><Text c="red">{error}</Text><RetryDataButton /></div> :
        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md" role={categories ? undefined : "status"} aria-label={categories ? undefined : "Đang tải danh mục"}>
          {!categories ? Array.from({ length: 4 }, (_, index) => <div className={styles.categoryCard} key={index} aria-hidden="true">
            <div className={styles.categoryPicture}><Skeleton height="100%" radius={0} /></div>
            <Skeleton height="1.5rem" width="65%" /><Skeleton mt="xs" height="1rem" width="85%" />
          </div>) : categories.map((category) => (
            <Link
              key={category.id}
              href={`/products?category=${encodeURIComponent(category.id)}`}
              className={styles.categoryCard}
            >
              <div className={styles.categoryPicture}>
                {isSafeMediaUrl(category.image_url) ? <StoreImage src={category.image_url} alt={category.name} fill sizes="(max-width: 768px) 50vw, 25vw" /> :
                  <span className={styles.categoryIcon} aria-hidden="true">{category.name.slice(0, 1).toLocaleUpperCase("vi-VN")}</span>}
              </div>
              <Title order={3} className={styles.categoryTitle}>{category.name}</Title>
              {category.description ? <Text className={styles.categoryDetail}>{category.description}</Text> : null}
            </Link>
          ))}
        </SimpleGrid>}
        {!error && categories?.length === 0 ? <Text c="dimmed">Chưa có danh mục sản phẩm.</Text> : null}
      </Container>
    </section>
  );
}
