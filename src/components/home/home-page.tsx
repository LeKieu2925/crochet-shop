import { HomeChartbox } from "@/components/home/home-chartbox";
import { HomeCharts } from "@/components/home/home-charts";
import { HomeCategories } from "@/components/home/home-categories";
import { HomeHero } from "@/components/home/home-hero";
import { HomeProducts } from "@/components/home/home-products";
import { HomePromotion } from "@/components/home/home-promotion";
import { HomeTutorials } from "@/components/home/home-tutorials";
import { getProductCategories, searchProducts } from "@/services/product.service";
import { getLearningHighlights } from "@/services/learning.service";

export async function HomePage() {
  const [categories, featured, newest, learning] = await Promise.all([
    getProductCategories(),
    searchProducts({ featured: true, limit: 3 }),
    searchProducts({ newest: true, limit: 3 }),
    getLearningHighlights(),
  ]);

  return (
    <main>
      <HomeHero />
      <HomeCategories categories={categories.data ?? []} />
      <HomeProducts
        title="Sản phẩm nổi bật"
        description="Một vài món đồ thủ công được yêu thích."
        products={featured.data ?? []}
        error={featured.error ?? categories.error ?? undefined}
        variant="featured"
      />
      <HomeProducts
        title="Sản phẩm mới"
        description="Khám phá những lựa chọn vừa có mặt tại Crochet Shop."
        products={newest.data ?? []}
        error={newest.error ?? categories.error ?? undefined}
        variant="new"
      />
      <HomePromotion />
      <HomeTutorials lessons={learning.lessons} />
      <HomeCharts charts={learning.charts} />
      <HomeChartbox />
    </main>
  );
}
