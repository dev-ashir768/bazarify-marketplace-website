"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";

import { ProductGrid } from "@/features/product/components/product-grid";
import { fetchCatalog } from "@/lib/api/catalog";
import { sessionHeaders } from "@/lib/api/session";
import { queryKeys } from "@/lib/query-keys";
import type { Store } from "@/types/catalog";

import type { PriceRange } from "./price-filter-popover";

type StoreProductSectionsProps = {
  stores: Store[];
  /** null = all stores (A→Z shelves). */
  selectedStoreId: string | null;
  price: PriceRange;
  pageSize: number;
};

type StoreShelfProps = {
  store: Store;
  price: PriceRange;
  pageSize: number;
  /** Eager-load images only on the first shelf. */
  priorityCount?: number;
  /** First shelves fetch immediately; the rest wait until near the viewport. */
  eager?: boolean;
};

function StoreShelf({ store, price, pageSize, priorityCount = 0, eager = false }: StoreShelfProps) {
  const rootRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(eager);

  useEffect(() => {
    if (active) return;
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setActive(true);
        io.disconnect();
      },
      { rootMargin: "240px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [active]);

  const filters = {
    store: store.slug,
    minPrice: price.min,
    maxPrice: price.max,
    pageSize,
  };

  const query = useInfiniteQuery({
    queryKey: queryKeys.products.storeShelf(store.slug, filters),
    queryFn: ({ pageParam }) =>
      fetchCatalog(
        {
          store: store.slug,
          minPrice: price.min,
          maxPrice: price.max,
          limit: pageSize,
          offset: pageParam,
        },
        sessionHeaders(),
      ),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
    enabled: active,
  });

  const products = useMemo(() => {
    const seen = new Set<string>();
    return (query.data?.pages.flatMap((p) => p.items) ?? []).filter(
      (p) => !seen.has(p.id) && seen.add(p.id),
    );
  }, [query.data]);

  const total = query.data?.pages[0]?.total ?? store.itemCount;

  // Hide shelves that truly have nothing for the current filters (only after a real fetch).
  if (active && !query.isPending && !query.isError && products.length === 0) {
    return null;
  }

  return (
    <section ref={rootRef} aria-labelledby={`store-shelf-${store.id}`} className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`store-shelf-${store.id}`} className="text-xl font-semibold text-ink xl:text-2xl">
          {store.name}
        </h3>
        {typeof total === "number" && total > 0 && (
          <p className="text-sm text-ink-muted">
            {total} {total === 1 ? "product" : "products"}
          </p>
        )}
      </div>

      {!active || query.isPending ? (
        <div className="h-64 animate-pulse rounded-3xl bg-surface" />
      ) : query.isError ? (
        <p role="alert" className="rounded-2xl bg-surface p-6 text-center text-ink-muted">
          Couldn&apos;t load products from {store.name}.
        </p>
      ) : (
        <ProductGrid
          products={products}
          priorityCount={priorityCount}
          emptyMessage={`No products from ${store.name}.`}
          tracking={{ source: "home", context: { store: store.slug } }}
        />
      )}

      {query.hasNextPage && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
            className="inline-flex h-12 items-center justify-center rounded-md bg-surface px-6 text-base font-medium text-ink hover:bg-surface/70 md:rounded-lg"
          >
            {query.isFetchingNextPage ? "Loading…" : `Show more from ${store.name}`}
          </button>
        </div>
      )}
    </section>
  );
}

/** Store Wise shelves: one heading + grid per store, A→Z (or a single selected store). */
export function StoreProductSections({
  stores,
  selectedStoreId,
  price,
  pageSize,
}: StoreProductSectionsProps) {
  const shelves = useMemo(() => {
    const list = selectedStoreId ? stores.filter((s) => s.id === selectedStoreId) : [...stores];
    return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  }, [stores, selectedStoreId]);

  if (shelves.length === 0) {
    return <p className="rounded-2xl bg-surface p-10 text-center text-ink-muted">No stores yet.</p>;
  }

  return (
    <div className="space-y-10 xl:space-y-14">
      {shelves.map((store, index) => (
        <StoreShelf
          key={store.id}
          store={store}
          price={price}
          pageSize={pageSize}
          priorityCount={index === 0 ? 5 : 0}
          eager={index < 2}
        />
      ))}
    </div>
  );
}
