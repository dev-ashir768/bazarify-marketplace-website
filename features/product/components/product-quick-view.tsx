"use client";

import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { routes } from "@/config/routes";
import type { ProductWithStore } from "@/types/catalog";

import { useProductDetail } from "../hooks/use-product-detail";
import { AddToCartForm } from "./add-to-cart-form";
import { DiscountBadge, SavingsPill } from "./badges";
import { PriceTag } from "./price-tag";
import { ProductGallery } from "./product-gallery";
import { RatingStars } from "./rating-stars";

type ProductQuickViewProps = {
  product: ProductWithStore;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Product essentials in a dialog: gallery, price, size, quantity and Add to Cart. */
export function ProductQuickView({ product: listProduct, open, onOpenChange }: ProductQuickViewProps) {
  // The card only has list data; the dialog needs variants, offers and all images.
  const { data: detail } = useProductDetail(listProduct.slug, open);
  const product = detail ?? listProduct;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto rounded-2xl p-4 sm:max-w-4xl md:p-6">
        <div className="grid gap-6 md:grid-cols-[1.05fr_1fr] md:gap-8">
          <div className="min-w-0">
            <ProductGallery images={product.images} thumbnails="bottom" />
          </div>

          <div className="flex min-w-0 flex-col gap-4 pr-0 md:pr-10">
            <div>
              {product.store && (
                <p className="text-xs text-ink-muted">
                  Sold by: <span className="font-semibold text-ink">{product.store.name}</span>
                </p>
              )}
              <DialogTitle className="mt-1 text-xl font-semibold text-ink md:text-2xl">{product.name}</DialogTitle>
              <p className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
                {product.rating.count > 0 ? (
                  <>
                    <RatingStars value={product.rating.average} className="text-base" />
                    <span className="font-bold text-ink">{product.rating.average}</span>
                    <span>({product.rating.count})</span>
                  </>
                ) : (
                  <span>No reviews yet</span>
                )}
                {product.soldCount > 0 && (
                  <>
                    <span aria-hidden>·</span>
                    <span>🔥 {product.soldCount} sold</span>
                  </>
                )}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} size="lg" />
                <DiscountBadge price={product.price} compareAtPrice={product.compareAtPrice} />
              </div>
              <SavingsPill price={product.price} compareAtPrice={product.compareAtPrice} />
            </div>

            <DialogDescription className="line-clamp-3 text-sm leading-relaxed text-ink-muted">
              {product.description}
            </DialogDescription>

            {detail ? (
              <AddToCartForm product={detail} onAdded={() => onOpenChange(false)} />
            ) : (
              <div aria-busy="true" className="h-32 animate-pulse rounded-xl bg-surface" />
            )}

            <Link
              href={routes.product(product.slug)}
              onClick={() => onOpenChange(false)}
              className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-brand hover:underline"
            >
              View full details
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
