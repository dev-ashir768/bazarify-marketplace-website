"use client";

import Link from "next/link";
import { StoreIcon } from "lucide-react";

import { routes } from "@/config/routes";
import { InfiniteProducts } from "@/features/product/components/infinite-products";
import type { Store } from "@/types/catalog";

/** One seller's shelf: every product they sell, loading as you scroll. */
export function StoreProducts({ store }: { store: Store }) {
  return (
    <section aria-labelledby="store-heading" className="mt-6 space-y-6">
      <header className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
          <StoreIcon className="size-7" strokeWidth={1.5} />
        </span>
        <div>
          <h1 id="store-heading" className="text-2xl font-semibold text-ink xl:text-[34px]">
            {store.name}
          </h1>
          <p className="text-sm text-ink-muted xl:text-base">
            {store.city && `${store.city} · `}
            {typeof store.itemCount === "number" &&
              `${store.itemCount} ${store.itemCount === 1 ? "product" : "products"}`}
          </p>
        </div>
      </header>
      <InfiniteProducts
        queryKey={["store", store.slug]}
        filters={{ store: store.slug, sort: "popularity" }}
        source="home"
        empty={<p className="rounded-2xl bg-surface p-10 text-center text-ink-muted">This store has no products right now.</p>}
        failed={
          <p role="alert" className="rounded-2xl bg-surface p-10 text-center text-ink-muted">
            We couldn&apos;t load this store&apos;s products. <Link href={routes.store(store.slug)} className="font-medium text-brand">Try again</Link>
          </p>
        }
      />
    </section>
  );
}
