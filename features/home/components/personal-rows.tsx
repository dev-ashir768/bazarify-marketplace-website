"use client";

import { useQuery } from "@tanstack/react-query";

import { GridSkeleton } from "@/features/product/components/infinite-products";
import { ProductGrid } from "@/features/product/components/product-grid";
import { api, type Schemas } from "@/lib/api/client";
import { mapListItem } from "@/lib/api/mappers";
import { sessionHeaders } from "@/lib/api/session";
import type { ProductWithStore } from "@/types/catalog";

const heading = "text-2xl font-semibold text-ink xl:text-[34px]";

/** Shelf title that says honestly where the picks come from. */
const TITLES: Record<string, string> = {
  personalized: "Recommended for You",
  cold_start: "Trending Right Now", // no history yet: what other shoppers are buying
};

/**
 * "Recommended for You". The shelf size comes from the admin's For You setting (no `limit` sent).
 * A skeleton holds its place while loading, since this row almost always has items.
 */
function ForYouRow() {
  const { data, isPending } = useQuery({
    queryKey: ["recommendations", "for-you"],
    queryFn: () => api<Schemas["RecommendationsOut"]>("/recommendations", { headers: sessionHeaders() }),
    staleTime: 60_000,
  });
  if (isPending) {
    return (
      <section aria-busy="true" className="space-y-6">
        <div className="h-9 w-72 animate-pulse rounded-lg bg-surface" />
        <GridSkeleton count={5} />
      </section>
    );
  }
  if (!data?.items.length) return null; // turned off by an admin, or nothing in stock
  const products = data.items.map(mapListItem) as ProductWithStore[];
  return (
    <section aria-label={TITLES[data.kind] ?? TITLES.personalized} className="space-y-6">
      <h2 className={heading}>{TITLES[data.kind] ?? TITLES.personalized}</h2>
      <ProductGrid
        products={products}
        tracking={{ source: "recommendation", context: { rec_kind: data.kind } }}
      />
    </section>
  );
}

/** One row of what this browser looked at recently. Hidden (no skeleton) for new visitors. */
function RecentlyViewedRow() {
  const { data } = useQuery({
    queryKey: ["recommendations", "recently-viewed"],
    queryFn: () =>
      api<Schemas["ProductListItem"][]>("/recommendations/recently-viewed", {
        query: { limit: 5 },
        headers: sessionHeaders(),
      }),
    staleTime: 60_000,
  });
  if (!data?.length) return null;
  return (
    <section aria-label="Recently Viewed" className="space-y-6">
      <h2 className={heading}>Recently Viewed</h2>
      <ProductGrid products={data.map(mapListItem) as ProductWithStore[]} />
    </section>
  );
}

export function PersonalRows() {
  return (
    <>
      <RecentlyViewedRow />
      <ForYouRow />
    </>
  );
}
