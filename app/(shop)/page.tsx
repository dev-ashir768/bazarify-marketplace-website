import { Suspense } from "react";

import { HeroBanners } from "@/features/home/components/hero-banners";
import { MarketplaceSection } from "@/features/home/components/marketplace-section";
import { PersonalRows } from "@/features/home/components/personal-rows";
import { TrustBadges } from "@/features/home/components/trust-badges";
import { banners } from "@/config/banners";
import { getCategories, getStores, searchCatalog } from "@/services/catalog.service";

const PAGE_SIZE = 15;

export default function HomePage() {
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
