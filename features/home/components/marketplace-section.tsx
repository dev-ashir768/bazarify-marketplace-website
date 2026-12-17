"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";

import { ProductGrid } from "@/features/product/components/product-grid";
import { fetchCatalog, type ProductPage } from "@/lib/api/catalog";
import { sessionHeaders } from "@/lib/api/session";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import type { Category, Store } from "@/types/catalog";

import { PickerDialog } from "./picker-dialog";
import { PriceFilterPopover, type PriceRange } from "./price-filter-popover";

/** Store Wise is a separate chunk — not downloaded until the user switches tabs. */
const StoreProductSections = dynamic(
  () => import("./store-product-sections").then((m) => ({ default: m.StoreProductSections })),
  { loading: () => <div aria-busy="true" className="h-96 animate-pulse rounded-3xl bg-surface" /> },
);

type BrowseMode = "product" | "store";
type OpenDialog = "picker" | null;

type MarketplaceSectionProps = {
  /** First page, rendered on the server with no filters. */
  firstPage: ProductPage;
  stores: Store[];
  categories: Category[];
  pageSize?: number;
};

const pillClass =
  "flex h-12.5 sm:w-auto w-full justify-center items-center gap-2 rounded-full bg-surface text-ink transition-colors hover:bg-surface/70 px-6 text-base";

export function MarketplaceSection({ firstPage, stores, categories, pageSize = 15 }: MarketplaceSectionProps) {
  const [mode, setMode] = useState<BrowseMode>("product");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [price, setPrice] = useState<PriceRange>({});
  const [dialog, setDialog] = useState<OpenDialog>(null);

  // Product Wise: flat catalog infinite query. Store Wise uses per-store shelves instead.
  const categoryPath = categories.find((c) => c.id === categoryId)?.path ?? null;
  const filters = {
    category: categoryPath,
    store: null as string | null,
    minPrice: price.min,
    maxPrice: price.max,
    // Mix root categories on the unfiltered home browse (1 from each by popularity).
    diversify: (categoryPath ? null : "category") as "category" | null,
  };
  const unfiltered = !filters.category && price.min === undefined && price.max === undefined;

  const query = useInfiniteQuery({
    queryKey: queryKeys.products.list({ ...filters, pageSize }),
    queryFn: ({ pageParam }) =>
      fetchCatalog({ ...filters, limit: pageSize, offset: pageParam }, sessionHeaders()),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
    initialData: unfiltered ? { pages: [firstPage], pageParams: [0] } : undefined,
    placeholderData: keepPreviousData,
    enabled: mode === "product",
  });
  const results = useMemo(() => {
    const seen = new Set<string>();
    return (query.data?.pages.flatMap((p) => p.items) ?? []).filter((p) => !seen.has(p.id) && seen.add(p.id));
  }, [query.data]);

  // Slider runs from 0 to the most expensive product, rounded up to the next 1,000.
  const priceBounds = useMemo(
    () => ({ min: 0, max: Math.ceil(Math.max(1000, firstPage.maxPrice ?? 0) / 1000) * 1000 }),
    [firstPage.maxPrice],
  );

  const selectedName =
    mode === "product"
      ? categories.find((c) => c.id === categoryId)?.name
      : stores.find((s) => s.id === storeId)?.name;

  const categoryCount = String(categories.length).padStart(2, "0");
  const storeCount = String(stores.length).padStart(2, "0");

  const browseLabel =
    selectedName ?? (mode === "product" ? `Browse all ${categoryCount} Categories` : `Browse all ${storeCount} Stores`);

  return (
    <section aria-labelledby="marketplace-heading" className="space-y-5 2xl:space-y-9">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h2 id="marketplace-heading" className="text-2xl font-semibold text-ink xl:text-3xl 2xl:text-[34px]">
          Marketplace
        </h2>

        <div className="flex flex-wrap items-center gap-2 xl:gap-3">
          <div role="tablist" aria-label="Browse by" className="flex h-12.5 sm:w-auto w-full rounded-full bg-surface p-1">
            {(["product", "store"] as const).map((value) => (
              <button
                key={value}
                role="tab"
                type="button"
                aria-selected={mode === value}
                onClick={() => setMode(value)}
                className={cn(
                  "rounded-full text-ink transition-colors h-10 sm:w-auto w-full px-5 text-base",
                  mode === value && "bg-white text-brand",
                )}
              >
                {value === "product" ? "Product Wise" : "Store Wise"}
              </button>
            ))}
          </div>

          <button type="button" className={cn(pillClass, "text-brand")} onClick={() => setDialog("picker")}>
            {browseLabel}
            <ChevronDownIcon className="md:size-5.5 size-4" />
          </button>

          <PriceFilterPopover
            bounds={priceBounds}
            value={price}
            triggerClassName={pillClass}
            onApply={setPrice}
          />
        </div>
      </div>

      {mode === "store" ? (
        <StoreProductSections stores={stores} selectedStoreId={storeId} price={price} pageSize={pageSize} />
      ) : (
        <>
          <div
            aria-busy={query.isFetching}
            className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}
          >
            {query.isError ? (
              <p role="alert" className="rounded-2xl bg-surface p-6 text-center text-ink-muted">
                We couldn&apos;t load products. Please try again.
              </p>
            ) : query.isPending ? (
              <div className="h-96 animate-pulse rounded-3xl bg-surface" />
            ) : (
              <ProductGrid
                products={results}
                priorityCount={5}
                emptyMessage="No products match these filters."
                tracking={{
                  source: filters.category ? "category" : "home",
                  context: filters.category ? { category: filters.category } : {},
                }}
              />
            )}
          </div>

          {query.hasNextPage && (
            <div className="mx-auto flex w-full max-w-80 justify-center pt-4">
              <button
                type="button"
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
                className="inline-flex h-14.5 w-full items-center justify-center rounded-md bg-surface px-6 text-base font-medium text-ink hover:bg-surface/70 md:rounded-lg"
              >
                {query.isFetchingNextPage ? "Loading…" : "View More"}
              </button>
            </div>
          )}
        </>
      )}

      {mode === "product" ? (
        <PickerDialog
          open={dialog === "picker"}
          onOpenChange={(open) => setDialog(open ? "picker" : null)}
          title="Select Category"
          description={`We have almost ${categoryCount}+ categories`}
          searchPlaceholder="Search categories..."
          allLabel="All Categories"
          options={categories}
          selectedId={categoryId}
          onSelect={setCategoryId}
        />
      ) : (
        <PickerDialog
          open={dialog === "picker"}
          onOpenChange={(open) => setDialog(open ? "picker" : null)}
          title="Select store"
          description={`We have almost ${storeCount}+ store`}
          searchPlaceholder="Search stores..."
          allLabel="All Stores"
          options={stores}
          selectedId={storeId}
          onSelect={setStoreId}
        />
      )}

    </section>
  );
}
