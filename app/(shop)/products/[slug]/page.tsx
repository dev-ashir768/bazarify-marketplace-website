import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { routes } from "@/config/routes";
import { ProductGallery } from "@/features/product/components/product-gallery";
import { ProductGrid } from "@/features/product/components/product-grid";
import { ProductInfo } from "@/features/product/components/product-info";
import { ProductReviews } from "@/features/product/components/product-reviews";
import { ProductViewTracker } from "@/features/product/components/product-view-tracker";
import {
  getProductBySlug,
  getProductReviews,
  getRelatedProducts,
} from "@/services/catalog.service";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return product ? { title: product.name, description: product.description } : {};
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  return (
    <div className="container py-10">
      <ProductViewTracker productId={product.id} />
      <Breadcrumbs
        items={[
          { label: "Marketplace", href: routes.home },
          ...(product.category ? [{ label: product.category.name, href: routes.search(product.category.name) }] : []),
          { label: product.name },
        ]}
      />
      <div className="mt-6 grid lg:items-start gap-x-10 lg:gap-x-16 gap-y-10 grid-cols-1 lg:grid-cols-[806fr_826fr]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <ProductGallery images={product.images} />
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <ProductInfo product={product} />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <Suspense fallback={<ReviewsSkeleton />}>
            <ProductReviewsSlot productId={product.id} />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={null}>
        <RelatedSlot productId={product.id} />
      </Suspense>
    </div>
  );
}

async function ProductReviewsSlot({ productId }: { productId: string }) {
  const { reviews, breakdown } = await getProductReviews(productId);
  return <ProductReviews productId={productId} reviews={reviews} breakdown={breakdown} />;
}

async function RelatedSlot({ productId }: { productId: string }) {
  const related = await getRelatedProducts(productId);
  if (related.length === 0) return null; // nothing in stock to suggest: no empty section
  return (
    <section aria-labelledby="related-heading" className="mt-12 space-y-6">
      <h2 id="related-heading" className="text-2xl font-semibold text-ink">
        You May Also Like
      </h2>
      <ProductGrid
        products={related}
        tracking={{ source: "recommendation", context: { rec_kind: "related" } }}
      />
    </section>
  );
}

function ReviewsSkeleton() {
  return (
    <div aria-busy="true" className="animate-pulse space-y-4">
      <div className="h-6 w-40 rounded bg-surface" />
      <div className="h-24 rounded-2xl bg-surface" />
      <div className="h-24 rounded-2xl bg-surface" />
    </div>
  );
}

function ProductPageSkeleton() {
  return (
    <div className="container animate-pulse py-6 xl:py-10">
      <div className="mb-12 h-4 w-48 rounded bg-surface" />
      <div className="grid gap-10 lg:grid-cols-2 xl:gap-16">
        <div className="aspect-[4/3.6] rounded-[28px] bg-surface" />
        <div className="space-y-4">
          <div className="h-9 w-2/3 rounded bg-surface" />
          <div className="h-5 w-1/3 rounded bg-surface" />
          <div className="h-10 w-1/2 rounded bg-surface" />
          <div className="h-12 w-full rounded-xl bg-surface" />
        </div>
      </div>
    </div>
  );
}
