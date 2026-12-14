import type { ProductWithStore } from "@/types/catalog";

import { ProductCard, type ProductCardTracking } from "./product-card";

type ProductGridProps = {
  products: ProductWithStore[];
  /** Number of leading cards to load eagerly. */
  priorityCount?: number;
  emptyMessage?: string;
  tracking?: ProductCardTracking;
  /** Added to each card's context as 0-based list position. */
  positionOffset?: number;
};

export function ProductGrid({
  products,
  priorityCount = 0,
  emptyMessage = "No products found.",
  tracking,
  positionOffset = 0,
}: ProductGridProps) {
  if (products.length === 0) {
    return <p className="rounded-2xl bg-surface p-10 text-center text-ink-muted">{emptyMessage}</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 xl:gap-x-8 xl:gap-y-10">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          priority={index < priorityCount}
          tracking={
            tracking
              ? {
                  source: tracking.source,
                  context: { ...tracking.context, position: positionOffset + index },
                }
              : undefined
          }
        />
      ))}
    </div>
  );
}
