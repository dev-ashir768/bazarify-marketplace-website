"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCartIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { useCartStore } from "@/features/cart/cart-store";
import { toCartItem } from "@/features/cart/to-cart-item";
import { trackEvent } from "@/lib/api/events";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { cn } from "@/lib/utils";
import type { ProductWithStore } from "@/types/catalog";

type AddToCartFormProps = {
  product: ProductWithStore;
  /** Called after adding instead of going to the cart page (e.g. quick view closes itself). */
  onAdded?: () => void;
};

function bestVariantForLabel(
  variants: NonNullable<ProductWithStore["variants"]>,
  label: string | undefined,
) {
  const matches = label ? variants.filter((v) => v.label === label) : [];
  return (
    matches.find((v) => v.inStock) ??
    matches[0] ??
    variants.find((v) => v.inStock) ??
    variants[0]
  );
}

export function AddToCartForm({ product, onAdded }: AddToCartFormProps) {
  const router = useRouter();
  const variants = product.variants ?? [];
  // Prefer product.sizes (already unique from mapper); fall back to unique labels from variants.
  const sizeOptions = [
    ...new Set(product.sizes?.length ? product.sizes : variants.map((v) => v.label)),
  ].filter(Boolean);
  const showSizes = sizeOptions.length > 1;
  const [size, setSize] = useState(
    () => bestVariantForLabel(variants, undefined)?.label ?? sizeOptions[0],
  );
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((state) => state.add);
  const variant = bestVariantForLabel(variants, size);
  const available = Boolean(variant?.inStock);

  const addToCart = () => {
    if (!variant) return;
    addItem(toCartItem(product, variant), quantity);
    trackEvent("add_to_cart", product.id, { variant_id: variant.variantId, quantity });
    if (onAdded) onAdded();
    else router.push(routes.cart);
  };

  return (
    <div className="space-y-5">
      {showSizes && (
        <fieldset>
          <legend className="mb-3 text-sm text-ink-muted uppercase">Size:</legend>
          <div className="flex flex-wrap gap-2.5">
            {sizeOptions.map((option) => {
              const optionVariant = bestVariantForLabel(variants, option);
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={size === option}
                  disabled={!optionVariant?.inStock}
                  onClick={() => setSize(option)}
                  className={cn(
                    "inline-flex h-12.5 min-w-12.5 items-center justify-center rounded-full border border-transparent bg-surface px-4 text-base whitespace-nowrap text-ink uppercase transition-colors hover:border-brand/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through",
                    size === option && "border-brand text-brand",
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex sm:flex-row flex-col items-center gap-3">
        <QuantityStepper value={quantity} onChange={setQuantity} size="lg" />
        <Button
          type="button"
          onClick={addToCart}
          disabled={!available}
          className="inline-flex h-14.5 items-center justify-center md:rounded-lg rounded-md bg-brand w-full px-6 text-base font-medium text-white sm:w-auto sm:flex-1 sm:max-w-100"
        >
          <ShoppingCartIcon className="size-5" />
          Add to Cart
        </Button>
      </div>

      <p className="text-lg text-ink-muted">
        Availability:{" "}
        <span className={cn("font-semibold text-base", available ? "text-ink" : "text-sale")}>
          {available ? "In stock" : "Out of stock"}
        </span>
      </p>
    </div>
  );
}
