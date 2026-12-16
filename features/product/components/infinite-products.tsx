"use client";

import { useEffect, useMemo, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";

import { fetchCatalog, type ProductFilters, type ProductPage } from "@/lib/api/catalog";
import { sessionHeaders } from "@/lib/api/session";
import { preloadImages } from "@/lib/preload-images";
import type { Schemas } from "@/lib/api/client";

import { ProductGrid } from "./product-grid";

const PAGE_SIZE = 24;

type Props = {
  filters: Omit<ProductFilters, "limit" | "offset">;
  queryKey: readonly unknown[];
  source: Schemas["EventSource"];
  /** Rendered once the first page is known (e.g. "123 products found"). */
  onTotal?: (total: number) => void;
  empty: React.ReactNode;
  /** Shown instead of the grid when the very first request fails. */
  failed: React.ReactNode;
};

export function GridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      className="grid animate-pulse grid-cols-1 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 xl:gap-x-8 xl:gap-y-10"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3">
          <div className="aspect-250/291 rounded-xl bg-surface" />
          <div className="h-4 w-3/4 rounded bg-surface" />
          <div className="h-4 w-1/3 rounded bg-surface" />
        </div>
      ))}
    </div>
  );
}

/**
 * Product grid that loads the next page as you near the bottom. Pages are fetched ahead of the
 * viewport and their images are warmed in idle time, so scrolling feels continuous.
 */
export function InfiniteProducts({ filters, queryKey, source, onTotal, empty, failed }: Props) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchCatalog({ ...filters, limit: PAGE_SIZE, offset: pageParam }, sessionHeaders()),
    initialPageParam: 0,
    getNextPageParam: (last: ProductPage, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return last.items.length > 0 && loaded < last.total ? loaded : undefined;
    },
    staleTime: 60_000,
  });
  const { data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;

  // One grid per fetched page (keeps each page's search_id and list positions for analytics),
  // with products already shown on an earlier page dropped (offsets shift when ranking changes).
  const pages = useMemo(() => {
    const seen = new Set<string>();
    const out: { items: ProductPage["items"]; searchId: string | null; offset: number }[] = [];
    let offset = 0;
    for (const page of data?.pages ?? []) {
      out.push({ items: page.items.filter((p) => !seen.has(p.id) && seen.add(p.id)), searchId: page.searchId, offset });
      offset += page.items.length;
    }
    return out;
  }, [data]);

  const total = data?.pages[0]?.total;
  useEffect(() => {
    if (total != null) onTotal?.(total);
  }, [total, onTotal]);

  // Warm images of the page that just arrived (the first screenful loads normally).
  const warmed = useRef(0);
  useEffect(() => {
    if (!data) return;
    for (let i = Math.max(warmed.current, 1); i < data.pages.length; i++) {
      preloadImages(data.pages[i].items.flatMap((p) => p.images.slice(0, 1).map((img) => img.url)));
    }
    warmed.current = data.pages.length;
  }, [data]);

  // Ask for the next page while the current one is still ~1.5 screens from the bottom.
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage || isFetchNextPageError) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: "0px 0px 1500px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, data]);

  if (query.isPending) return <GridSkeleton />;
  if (query.isError) return <>{failed}</>;
  if (pages[0]?.items.length === 0) return <>{empty}</>;

  return (
    <div className="space-y-8 xl:space-y-10">
      {pages.map((page, i) => (
        <ProductGrid
          key={i}
          products={page.items}
          priorityCount={i === 0 ? 5 : 0}
          positionOffset={page.offset}
          tracking={{ source, context: page.searchId ? { search_id: page.searchId } : {} }}
        />
      ))}

      {isFetchingNextPage && <GridSkeleton count={5} />}

      {isFetchNextPageError && (
        <div className="flex flex-col items-center gap-3 py-4 text-sm text-ink-muted">
          Couldn&apos;t load more products.
          <button
            type="button"
            onClick={() => void fetchNextPage()}
            className="rounded-lg bg-surface px-5 py-3 font-medium text-ink hover:bg-surface/70"
          >
            Try again
          </button>
        </div>
      )}

      {hasNextPage ? (
        <div ref={sentinel} aria-hidden className="h-px" />
      ) : (
        <p className="py-4 text-center text-sm text-ink-muted">You&apos;ve seen everything.</p>
      )}
    </div>
  );
}
