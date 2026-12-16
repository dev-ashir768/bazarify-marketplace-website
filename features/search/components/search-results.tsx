"use client";

import { useState } from "react";
import Link from "next/link";
import { SearchXIcon } from "lucide-react";

import { routes } from "@/config/routes";
import { InfiniteProducts } from "@/features/product/components/infinite-products";

/** Results load as you scroll; the count comes from the first page. */
export function SearchResults({ query }: { query: string }) {
  const [total, setTotal] = useState<number | null>(null);

  return (
    <section aria-labelledby="search-heading" className="mt-6 space-y-6">
      <header>
        <h1 id="search-heading" className="text-2xl font-semibold text-ink xl:text-[34px]">
          Results for “{query}”
        </h1>
        <p className="mt-1 min-h-6 text-sm text-ink-muted xl:text-base">
          {total != null && `${total} ${total === 1 ? "product" : "products"} found`}
        </p>
      </header>
      <InfiniteProducts
        key={query}
        queryKey={["search", query]}
        filters={{ q: query }}
        source="search"
        onTotal={setTotal}
        empty={
          <EmptyState
            as="h2"
            title="No products found"
            text="Check the spelling or try a broader word, like a store or category name."
          />
        }
        failed={<EmptyState title="Search failed" text="We couldn't load results. Please try again." />}
      />
    </section>
  );
}

function EmptyState({ title, text, as: Heading = "h1" }: { title: string; text: string; as?: "h1" | "h2" }) {
  return (
    <div className="mt-6 grid place-items-center gap-3 rounded-3xl bg-surface px-6 py-16 text-center xl:mt-8 xl:py-20">
      <SearchXIcon className="size-12 text-brand" strokeWidth={1.5} />
      <Heading className="text-xl font-semibold text-ink xl:text-2xl">{title}</Heading>
      <p className="max-w-lg text-sm text-ink-muted xl:text-base">{text}</p>
      <Link
        href={routes.home}
        className="mt-2 inline-flex h-14.5 items-center justify-center md:rounded-lg rounded-md bg-brand px-6 text-base min-w-80 font-medium text-white transition-colors hover:bg-brand/90"
      >
        Browse Marketplace
      </Link>
    </div>
  );
}
