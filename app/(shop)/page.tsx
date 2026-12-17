import { Suspense } from "react";
import dynamic from "next/dynamic";

import { HeroBanners } from "@/features/home/components/hero-banners";
import { MarketplaceSection } from "@/features/home/components/marketplace-section";
import { TrustBadges } from "@/features/home/components/trust-badges";
import { ProductGrid } from "@/features/product/components/product-grid";
import { getCategories, getHomeBanners, getPromotionShelves, getStores, searchCatalog } from "@/services/catalog.service";

/** Below-the-fold personalization — own chunk, after marketplace. */
const PersonalRows = dynamic(
  () => import("@/features/home/components/personal-rows").then((m) => ({ default: m.PersonalRows })),
  { loading: () => null },
);

const PAGE_SIZE = 15;

/**
 * Hero + marketplace stream in parallel (neither waits on the other).
 * Cached reads use browse/shelf profiles; PersonalRows stay client-side (session id).
 */
export default function HomePage() {
  return (
    <div className="container space-y-6 py-6 md:space-y-8 md:py-8 2xl:space-y-10">
      <Suspense fallback={<HeroSkeleton />}>
        <HomeHero />
      </Suspense>
      <Suspense fallback={null}>
        <PromotionShelves />
      </Suspense>
      <Suspense fallback={<div aria-busy="true" className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <Marketplace />
      </Suspense>
      <Suspense fallback={null}>
        <PersonalRows />
      </Suspense>
    </div>
  );
}

async function HomeHero() {
  const banners = await getHomeBanners();
  return (
    <HeroBanners hero={banners.hero} side={banners.side}>
      <TrustBadges />
    </HeroBanners>
  );
}

/** Admin-run seasonal shelves ("Ramadan Special"), above the marketplace. */
async function PromotionShelves() {
  const shelves = await getPromotionShelves();
  return shelves.map((shelf) => (
    <section key={shelf.id} aria-label={shelf.title} className="space-y-5 2xl:space-y-9">
      <h2 className="text-2xl font-semibold text-ink xl:text-3xl 2xl:text-[34px]">{shelf.title}</h2>
      <ProductGrid
        products={shelf.items}
        tracking={{ source: "home", context: { promotion_id: shelf.id } }}
      />
    </section>
  ));
}

async function Marketplace() {
  const [firstPage, stores, categories] = await Promise.all([
    searchCatalog({ limit: PAGE_SIZE, diversify: "category" }),
    getStores(),
    getCategories(),
  ]);
  return <MarketplaceSection firstPage={firstPage} stores={stores} categories={categories} pageSize={PAGE_SIZE} />;
}

function HeroSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid animate-pulse gap-4 lg:grid-cols-[1283fr_414fr] lg:grid-rows-[auto_auto] xl:gap-6"
    >
      <div className="aspect-1283/447 rounded-xl bg-surface md:rounded-2xl lg:col-start-1 lg:row-start-1" />
      <div className="grid grid-cols-2 gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid-cols-1 lg:grid-rows-2 xl:gap-6">
        <div className="aspect-414/300 rounded-xl bg-surface md:rounded-2xl lg:aspect-auto lg:h-full lg:min-h-0" />
        <div className="aspect-414/300 rounded-xl bg-surface md:rounded-2xl lg:aspect-auto lg:h-full lg:min-h-0" />
      </div>
      <div className="h-16 rounded-xl bg-surface lg:col-start-1 lg:row-start-2" />
    </div>
  );
}
