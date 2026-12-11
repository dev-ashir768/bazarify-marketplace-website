"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, EyeIcon, ShoppingCartIcon } from "lucide-react";

import { routes } from "@/config/routes";
import { useQueryClient } from "@tanstack/react-query";

import { useCartStore } from "@/features/cart/cart-store";
import { toCartItem } from "@/features/cart/to-cart-item";
import { trackEvent } from "@/lib/api/events";

import { fetchProductDetail } from "../hooks/use-product-detail";
import { cn } from "@/lib/utils";
import type { ProductWithStore } from "@/types/catalog";

import { ProductQuickView } from "./product-quick-view";

type ProductCardActionsProps = {
  product: ProductWithStore;
  className?: string;
};

/*
 * On devices with a mouse the buttons drop down from under the heart on card hover (or keyboard focus)
 * and go back up the same way when the pointer leaves. Keyboard focus (focus-visible) also reveals them;
 * a mouse click does not, so the buttons never get stuck open after clicking.
 * Touch screens have no hover, so there they are always visible.
 */
const reveal = cn(
  "[@media(hover:hover)]:-translate-y-3 [@media(hover:hover)]:scale-90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:ease-in",
  "[@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:ease-out",
  "[@media(hover:hover)]:group-has-focus-visible:translate-y-0 [@media(hover:hover)]:group-has-focus-visible:scale-100 [@media(hover:hover)]:group-has-focus-visible:opacity-100 [@media(hover:hover)]:group-has-focus-visible:ease-out",
);

/*
 * Mirrored stagger: in = cart then eye, out = eye then cart.
 * The delay sits on the cart while leaving and on the eye while entering.
 */
const firstIn =
  "[@media(hover:hover)]:delay-75 [@media(hover:hover)]:group-hover:delay-0 [@media(hover:hover)]:group-has-focus-visible:delay-0";
const secondIn =
  "[@media(hover:hover)]:delay-0 [@media(hover:hover)]:group-hover:delay-75 [@media(hover:hover)]:group-has-focus-visible:delay-75";

const roundButton =
  // Tailwind v4 animates translate/scale as their own CSS properties, so list them explicitly.
  // The button's own hover/press zoom uses `transform`, so it never fights the reveal's `scale`.
  "grid size-10 place-items-center rounded-full shadow-sm transition-[translate,scale,opacity,transform,background-color,color] duration-300 hover:[transform:scale(1.06)] focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none active:[transform:scale(0.94)]";

/** Quick-add to cart and quick view, stacked under the wishlist heart on a product card. */
export function ProductCardActions({ product, className }: ProductCardActionsProps) {
  const router = useRouter();
  const add = useCartStore((state) => state.add);
  const inCart = useCartStore((state) => state.items.some((item) => item.productId === product.id));
  const [justAdded, setJustAdded] = useState(false);
  const [quickView, setQuickView] = useState(false);
  const [adding, setAdding] = useState(false);
  const queryClient = useQueryClient();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  // List items don't carry variants: load the product, then add its default variant.
  // When there is a size/colour to choose, open the quick view instead of guessing.
  const addToCart = async () => {
    if (inCart) {
      router.push(routes.cart);
      return;
    }
    if (adding) return;
    setAdding(true);
    try {
      const detail = await fetchProductDetail(queryClient, product.slug);
      const variants = detail.variants ?? [];
      if (variants.length > 1) {
        setQuickView(true);
        return;
      }
      const variant = variants.find((v) => v.inStock);
      if (!variant) {
        router.push(routes.product(product.slug));
        return;
      }
      add(toCartItem(detail, variant));
      trackEvent("add_to_cart", product.id, { variant_id: variant.variantId, quantity: 1 });
    } catch {
      router.push(routes.product(product.slug));
      return;
    } finally {
      setAdding(false);
    }
    setJustAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <>
      <div className={cn("flex flex-col gap-2", className)}>
        <button
          type="button"
          aria-label={inCart ? `${product.name} is in your cart. View cart` : `Add ${product.name} to cart`}
          title={inCart ? "In cart · View cart" : "Add to cart"}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void addToCart();
          }}
          className={cn(
            roundButton,
            inCart ? "bg-brand text-white" : cn("bg-white text-ink hover:text-brand", reveal, firstIn),
            justAdded && "animate-[cart-pop_450ms_ease-out]",
          )}
        >
          {justAdded ? (
            <CheckIcon className="size-5" strokeWidth={2.5} />
          ) : (
            <ShoppingCartIcon className={cn("size-5", inCart && "fill-white/25")} strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          aria-label={`Quick view ${product.name}`}
          title="Quick view"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setQuickView(true);
          }}
          className={cn(roundButton, "bg-white text-ink hover:text-brand", reveal, secondIn)}
        >
          <EyeIcon className="size-5" strokeWidth={1.75} />
        </button>
      </div>

      {/* Screen readers hear the confirmation; sighted users see the check + purple button. */}
      <span aria-live="polite" className="sr-only">
        {justAdded ? `${product.name} added to cart` : ""}
      </span>

      {quickView && <ProductQuickView product={product} open={quickView} onOpenChange={setQuickView} />}
    </>
  );
}
