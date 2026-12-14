"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

import { routes } from "@/config/routes";
import { WishlistButton } from "@/features/wishlist/components/wishlist-button";
import { rememberListClick } from "@/lib/api/events";
import type { Schemas } from "@/lib/api/client";
import type { ProductWithStore } from "@/types/catalog";

import { DiscountBadge, SavingsPill } from "./badges";
import { PriceTag } from "./price-tag";
import { ProductCardActions } from "./product-card-actions";
import { RatingStars } from "./rating-stars";

export type ProductCardTracking = {
  source: Schemas["EventSource"];
  context?: Record<string, unknown>;
};

type ProductCardProps = {
  product: ProductWithStore;
  priority?: boolean;
  /** List click attribution (search / recommendation analytics). */
  tracking?: ProductCardTracking;
};

export function ProductCard({ product, priority = false, tracking }: ProductCardProps) {
  const image = product.images[0];
  const rootRef = useRef<HTMLElement>(null);
  const sent = useRef(false);

  function trackClick() {
    if (!tracking || sent.current) return;
    sent.current = true;
    rememberListClick(product.id, tracking);
  }

  // Capture-phase listener — survives Next.js Link soft-nav quirks that skip React onClick.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !tracking) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      // Wishlist / cart controls — not a product open.
      if (target?.closest("button")) return;
      trackClick();
    };
    el.addEventListener("click", onClick, true);
    return () => el.removeEventListener("click", onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- track once per product/tracking identity
  }, [product.id, tracking?.source, JSON.stringify(tracking?.context ?? {})]);

  return (
    <article ref={rootRef} className="group relative flex flex-col">
      <Link
        href={routes.product(product.slug)}
        aria-label={product.name}
        className="absolute inset-0 z-[1]"
        onPointerDown={trackClick}
        onClick={trackClick}
      />

      <div className="relative aspect-250/291 overflow-hidden rounded-xl bg-surface">
        {image && (
          <Image
            src={image.url}
            alt={image.alt}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 18vw, (min-width: 1024px) 23vw, (min-width: 768px) 31vw, 48vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
        <DiscountBadge
          price={product.price}
          compareAtPrice={product.compareAtPrice}
          className="absolute top-2.5 left-2.5 z-[2] xl:top-3.5 xl:left-3"
        />
        <WishlistButton
          productId={product.id}
          productName={product.name}
          className="absolute top-2 right-2 z-[2] xl:top-2"
        />
        <ProductCardActions product={product} className="absolute top-14 right-2 z-[2]" />
      </div>

      <div className="relative z-0 mt-3 flex flex-col gap-2 xl:mt-3.5 xl:gap-2.5">
        <h3 className="line-clamp-1 text-ink-muted text-base">{product.name}</h3>

        <div className="flex items-center md:justify-between gap-2 text-base text-ink-muted">
          <span className="flex items-center gap-1.5 xl:gap-2">
            <RatingStars value={product.rating.average} className="text-base" />
            <span className="font-bold text-ink">{product.rating.average}</span>
            <span className="hidden 2xl:inline">({product.rating.count})</span>
          </span>
          {product.soldCount > 0 && <span className="shrink-0 text-sm">🔥 {product.soldCount} sold</span>}
        </div>

        <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} />
        <SavingsPill price={product.price} compareAtPrice={product.compareAtPrice} className="self-start" />
      </div>
    </article>
  );
}
