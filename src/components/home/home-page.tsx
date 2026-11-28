import { Suspense } from "react";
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

export function HomePage() {
  const categories = getProductCategories();
  const featured = searchProducts({ featured: true, limit: 3 });
  const newest = searchProducts({ newest: true, limit: 3 });
  const promotions = getCurrentPublicPromotions();
  const learning = getLearningHighlights();

  return (
    <main>
      <HomeHero />
      <Suspense fallback={<HomeCategories />}>
        <CategorySection result={categories} />
      </Suspense>
      <Suspense fallback={<HomeProducts title="Sản phẩm nổi bật" variant="featured" />}>
        <ProductSection result={featured} title="Sản phẩm nổi bật" variant="featured" />
      </Suspense>
      <Suspense fallback={<HomeProducts title="Sản phẩm mới" variant="new" />}>
        <ProductSection result={newest} title="Sản phẩm mới" variant="new" />
      </Suspense>
      <Suspense fallback={<HomePromotion />}>
        <PromotionSection result={promotions} />
      </Suspense>
      <Suspense fallback={<><HomeTutorials /><HomeCharts /></>}>
        <LearningSection result={learning} />
      </Suspense>
      <HomeChartbox />
    </main>
  );
}

async function CategorySection({ result }: { result: ReturnType<typeof getProductCategories> }) {
  const categories = await result;
  return <HomeCategories categories={categories.data ?? undefined} error={categories.error ?? undefined} />;
}

async function ProductSection({ result, title, variant }: {
  result: ReturnType<typeof searchProducts>;
  title: string;
  variant: "featured" | "new";
}) {
  const { data, error } = await result;
  return <HomeProducts title={title} products={data ?? []} error={error ?? undefined} variant={variant} />;
}

async function PromotionSection({ result }: { result: ReturnType<typeof getCurrentPublicPromotions> }) {
  return <HomePromotion promotions={await result} />;
}

async function LearningSection({ result }: { result: ReturnType<typeof getLearningHighlights> }) {
  const learning = await result;
  return (
    <>
      <HomeTutorials lessons={learning.lessons} />
      <HomeCharts charts={learning.charts} />
    </>
  );
}
