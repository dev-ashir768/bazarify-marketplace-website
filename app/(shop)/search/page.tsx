import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchXIcon } from "lucide-react";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { routes } from "@/config/routes";
import { ProductGrid } from "@/features/product/components/product-grid";
import { SEARCH_PAGE_SIZE, searchProducts } from "@/services/catalog.service";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="container py-10">
      <Breadcrumbs items={[{ label: "Marketplace", href: routes.home }, { label: "Search" }]} />
      <Suspense fallback={<ResultsSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q, page: rawPage } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const page = Math.max(1, Number(Array.isArray(rawPage) ? rawPage[0] : rawPage) || 1);

  if (!query) {
    return (
      <EmptyState
        title="What are you looking for?"
        text="Type a product, store or category in the search bar above."
      />
    );
  }

  const { items: results, total } = await searchProducts(query, page);
  const pages = Math.ceil(total / SEARCH_PAGE_SIZE);
  const pageHref = (n: number) => `${routes.search(query)}${n > 1 ? `&page=${n}` : ""}`;

  return (
    <section aria-labelledby="search-heading" className="mt-6 space-y-6">
      <header>
        <h1 id="search-heading" className="text-2xl font-semibold text-ink xl:text-[34px]">
          Results for “{query}”
        </h1>
        <p className="mt-1 text-sm text-ink-muted xl:text-base">
          {total} {total === 1 ? "product" : "products"} found
        </p>
      </header>

      {results.length > 0 ? (
        <>
          <ProductGrid products={results} priorityCount={5} />
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-center gap-4 pt-4 text-sm">
              {page > 1 && (
                <Link href={pageHref(page - 1)} className="rounded-lg bg-surface px-5 py-3 font-medium text-ink hover:bg-surface/70">
                  Previous
                </Link>
              )}
              <span className="text-ink-muted">
                Page {page} of {pages}
              </span>
              {page < pages && (
                <Link href={pageHref(page + 1)} className="rounded-lg bg-surface px-5 py-3 font-medium text-ink hover:bg-surface/70">
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      ) : (
        <EmptyState
          as="h2"
          title="No products found"
          text="Check the spelling or try a broader word, like a store or category name."
        />
      )}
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

function ResultsSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 animate-pulse space-y-6 xl:mt-8">
      <div className="h-9 w-72 rounded bg-surface" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="aspect-3/4 rounded-2xl bg-surface" />
        ))}
      </div>
    </div>
  );
}
