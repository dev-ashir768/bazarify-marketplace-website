import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchXIcon } from "lucide-react";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { routes } from "@/config/routes";
import { SearchResults } from "@/features/search/components/search-results";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="container py-10">
      <Breadcrumbs items={[{ label: "Marketplace", href: routes.home }, { label: "Search" }]} />
      <Suspense fallback={<ResultsSkeleton />}>
        <SearchPageBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchPageBody({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q, page: rawPage } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const page = Math.max(1, Number(Array.isArray(rawPage) ? rawPage[0] : rawPage) || 1);

  if (!query) {
    return (
      <div className="mt-6 grid place-items-center gap-3 rounded-3xl bg-surface px-6 py-16 text-center xl:mt-8 xl:py-20">
        <SearchXIcon className="size-12 text-brand" strokeWidth={1.5} />
        <h1 className="text-xl font-semibold text-ink xl:text-2xl">What are you looking for?</h1>
        <p className="max-w-lg text-sm text-ink-muted xl:text-base">
          Type a product, store or category in the search bar above.
        </p>
        <Link
          href={routes.home}
          className="mt-2 inline-flex h-14.5 items-center justify-center md:rounded-lg rounded-md bg-brand px-6 text-base min-w-80 font-medium text-white transition-colors hover:bg-brand/90"
        >
          Browse Marketplace
        </Link>
      </div>
    );
  }

  return <SearchResults query={query} page={page} />;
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
