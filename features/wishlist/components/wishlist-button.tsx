"use client";

import { HeartIcon } from "lucide-react";

import { useAccount } from "@/features/account/hooks";
import { addWishlist, removeWishlist } from "@/services/account.service";
import { trackEvent } from "@/lib/api/events";
import { cn } from "@/lib/utils";

import { useWishlistStore } from "../wishlist-store";

type WishlistButtonProps = {
  productId: string;
  productName: string;
  className?: string;
};

export function WishlistButton({ productId, productName, className }: WishlistButtonProps) {
  const saved = useWishlistStore((state) => state.ids.includes(productId));
  const toggle = useWishlistStore((state) => state.toggle);
  const { user } = useAccount();

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        // Guest list stays in localStorage; also emit analytics events so admin dashboards count them.
        const nextSaved = !saved;
        toggle(productId);
        // Signed in: the account's list is the source of truth, so save it there too (undo here on failure).
        if (user) {
          (nextSaved ? addWishlist : removeWishlist)(productId).catch(() => toggle(productId));
        }
        trackEvent(nextSaved ? "wishlist_add" : "wishlist_remove", productId, {}, "home");
      }}
      className={cn(
        "grid place-items-center rounded-full bg-white text-ink shadow-sm transition-transform hover:scale-105 size-10",
        className,
      )}
    >
      <HeartIcon
        className={cn("size-6", saved && "fill-sale text-sale")}
        strokeWidth={1.75}
      />
    </button>
  );
}
