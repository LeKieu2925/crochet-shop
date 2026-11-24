import { Card, Container, SimpleGrid, Text, Title } from "@mantine/core";
import type { Category } from "@/types/catalog";
import { SectionHeading } from "@/components/home/section-heading";
import styles from "./home-page.module.css";

export function HomeCategories({ categories }: { categories: Category[] }) {
  return (
    <section className={styles.section} aria-labelledby="category-title">
      <Container size="xl">
        <SectionHeading
          eyebrow="Bắt đầu từ điều bạn cần"
          title="Góc nhỏ của người mê len"
          description="Từ cuộn len đầu tiên đến những dụng cụ đồng hành cùng bạn."
          action={{ label: "Xem tất cả danh mục", href: "/products" }}
        />
        <SimpleGrid cols={{ base: 2, sm: 2, md: 4 }} spacing="md" className={styles.categoryGrid}>
          {categories.map((category, index) => (
            <Card
              key={category.id}
              component="a"
              href={`/products?category=${encodeURIComponent(category.id)}`}
              className={styles.categoryCard}
              radius="lg"
              padding="lg"
            >
              <span className={styles.categoryIcon} data-kind={index % 4} aria-hidden="true">
                {category.name.slice(0, 1).toLocaleUpperCase("vi-VN")}
              </span>
              <Title order={3} className={styles.categoryTitle}>{category.name}</Title>
              <Text className={styles.categoryDetail}>{category.description || "Khám phá sản phẩm thuộc danh mục này."}</Text>
              <span className={styles.categoryArrow} aria-hidden="true">↗</span>
            </Card>
          ))}
        </SimpleGrid>
        {categories.length === 0 ? <Text c="dimmed">Chưa có danh mục sản phẩm.</Text> : null}
      </Container>
    </section>
  );
}
