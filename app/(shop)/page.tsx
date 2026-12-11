import { Suspense } from "react";

import { HeroBanners } from "@/features/home/components/hero-banners";
import { MarketplaceSection } from "@/features/home/components/marketplace-section";
import { PersonalRows } from "@/features/home/components/personal-rows";
import { TrustBadges } from "@/features/home/components/trust-badges";
import { getCategories, getHomeBanners, getStores, searchCatalog } from "@/services/catalog.service";

const PAGE_SIZE = 15;

/** Banners come from a cached call (prerendered); catalog data streams in behind Suspense. */
export default async function HomePage() {
  const banners = await getHomeBanners();
  return (
    <div className="container space-y-6 py-6 md:space-y-10 md:py-8">
      <HeroBanners hero={banners.hero} side={banners.side}>
        <TrustBadges />
      </HeroBanners>
      <Suspense fallback={null}>
        <PersonalRows />
      </Suspense>
      <Suspense fallback={<div aria-busy="true" className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <Marketplace />
      </Suspense>
    </div>
  );
}

async function Marketplace() {
  const [firstPage, stores, categories] = await Promise.all([
    searchCatalog({ limit: PAGE_SIZE }),
    getStores(),
    getCategories(),
  ]);
  return <MarketplaceSection firstPage={firstPage} stores={stores} categories={categories} pageSize={PAGE_SIZE} />;
}
