import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { routes } from "@/config/routes";
import { StoreProducts } from "@/features/stores/store-products";
import { getStore } from "@/services/catalog.service";

export async function generateMetadata({ params }: PageProps<"/stores/[slug]">): Promise<Metadata> {
  const store = await getStore((await params).slug);
  return { title: store ? `${store.name} — products` : "Store" };
}

async function StoreBody({ params }: Pick<PageProps<"/stores/[slug]">, "params">) {
  const store = await getStore((await params).slug);
  if (!store) notFound();
  return (
    <>
      <Breadcrumbs items={[{ label: "Marketplace", href: routes.home }, { label: store.name }]} />
      <StoreProducts store={store} />
    </>
  );
}

export default function StorePage({ params }: PageProps<"/stores/[slug]">) {
  return (
    <div className="container py-10">
      <Suspense fallback={<div aria-busy="true" className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <StoreBody params={params} />
      </Suspense>
    </div>
  );
}
