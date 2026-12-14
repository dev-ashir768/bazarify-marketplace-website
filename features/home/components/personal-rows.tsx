"use client";

import { useQuery } from "@tanstack/react-query";

import { ProductGrid } from "@/features/product/components/product-grid";
import { api, type Schemas } from "@/lib/api/client";
import { mapListItem } from "@/lib/api/mappers";
import { sessionHeaders } from "@/lib/api/session";
import type { ProductWithStore } from "@/types/catalog";

/** One personalised row (needs this browser's session id, so it loads client-side). */
function Row({
  title,
  path,
  trackRecommendation,
}: {
  title: string;
  path: string;
  /** When true, card clicks count toward recommendation analytics. */
  trackRecommendation?: boolean;
}) {
  const { data } = useQuery({
    queryKey: ["recommendations", path],
    queryFn: async () => {
      // "For you" returns { kind, items }; "recently viewed" returns the list itself.
      const res = await api<Schemas["RecommendationsOut"] | Schemas["ProductListItem"][]>(path, {
        query: { limit: 5 },
        headers: sessionHeaders(),
      });
      if (Array.isArray(res)) {
        return { products: res.map(mapListItem) as ProductWithStore[], kind: null as string | null };
      }
      return { products: res.items.map(mapListItem) as ProductWithStore[], kind: res.kind };
    },
  });
  if (!data?.products.length) return null;
  const tracking =
    trackRecommendation && data.kind
      ? { source: "recommendation" as const, context: { rec_kind: data.kind } }
      : undefined;
  return (
    <section aria-label={title} className="space-y-6">
      <h2 className="text-2xl font-semibold text-ink xl:text-[34px]">{title}</h2>
      <ProductGrid products={data.products} tracking={tracking} />
    </section>
  );
}

/** "Recently viewed" and "Recommended for you": hidden until there is something to show. */
export function PersonalRows() {
  return (
    <>
      <Row title="Recently Viewed" path="/recommendations/recently-viewed" />
      <Row title="Recommended for You" path="/recommendations" trackRecommendation />
    </>
  );
}
