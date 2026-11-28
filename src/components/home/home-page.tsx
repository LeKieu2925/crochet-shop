import { HomeChartbox } from "@/components/home/home-chartbox";
import { HomeCharts } from "@/components/home/home-charts";
import { HomeCategories } from "@/components/home/home-categories";
import { HomeHero } from "@/components/home/home-hero";
import { HomeProducts } from "@/components/home/home-products";
import { HomePromotion } from "@/components/home/home-promotion";
import { HomeTutorials } from "@/components/home/home-tutorials";
import { getProductCategories, searchProducts } from "@/services/product.service";
import { getLearningHighlights } from "@/services/learning.service";
import { getCurrentPublicPromotions } from "@/services/promotion.service";

export async function HomePage() {
  const [categories, featured, newest, learning, promotions] = await Promise.all([
    getProductCategories(),
    searchProducts({ featured: true, limit: 3 }),
    searchProducts({ newest: true, limit: 3 }),
    getLearningHighlights(),
    getCurrentPublicPromotions(),
  ]);

  return (
    <main>
      <HomeHero />
      <HomeCategories categories={categories.data ?? []} />
      <HomeProducts
        title="Sản phẩm nổi bật"
        products={featured.data ?? []}
        error={featured.error ?? categories.error ?? undefined}
        variant="featured"
      />
      <HomeProducts
        title="Sản phẩm mới"
        products={newest.data ?? []}
        error={newest.error ?? categories.error ?? undefined}
        variant="new"
      />
      <HomePromotion promotions={promotions} />
      <HomeTutorials lessons={learning.lessons} />
      <HomeCharts charts={learning.charts} />
      <HomeChartbox />
    </main>
  );
}
