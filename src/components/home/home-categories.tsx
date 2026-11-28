import Link from "next/link";
import { Container, SimpleGrid, Text, Title } from "@mantine/core";
import type { Category } from "@/types/catalog";
import { SectionHeading } from "@/components/home/section-heading";
import { StoreImage } from "@/components/layout/store-image";
import { isSafeMediaUrl } from "@/services/learning.service";
import styles from "./home-page.module.css";

export function HomeCategories({ categories }: { categories: Category[] }) {
  return (
    <section className={styles.section} aria-label="Danh mục sản phẩm">
      <Container size="xl">
        <SectionHeading
          title="Danh mục sản phẩm"
          action={{ label: "Xem sản phẩm", href: "/products" }}
        />
        <SimpleGrid cols={{ base: 1, xs: 2, md: Math.min(Math.max(categories.length, 1), 4) }} spacing="md">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/products?category=${encodeURIComponent(category.id)}`}
              className={styles.categoryCard}
            >
              {isSafeMediaUrl(category.image_url) ? <div className={styles.categoryPicture}>
                <StoreImage src={category.image_url} alt={category.name} fill sizes="(max-width: 768px) 50vw, 25vw" />
              </div> : <span className={styles.categoryIcon} aria-hidden="true">
                {category.name.slice(0, 1).toLocaleUpperCase("vi-VN")}
              </span>}
              <Title order={3} className={styles.categoryTitle}>{category.name}</Title>
              {category.description ? <Text className={styles.categoryDetail}>{category.description}</Text> : null}
            </Link>
          ))}
        </SimpleGrid>
        {categories.length === 0 ? <Text c="dimmed">Chưa có danh mục sản phẩm.</Text> : null}
      </Container>
    </section>
  );
}
