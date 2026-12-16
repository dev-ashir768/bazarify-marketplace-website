"use client";

import { useEffect, useRef } from "react";

import { useAccount } from "@/features/account/hooks";
import { addWishlist, listWishlistIds } from "@/services/account.service";

import { useWishlistStore } from "./wishlist-store";

/**
 * Keeps the browser's wishlist and the account's in step.
 * - Signing in: items saved as a guest are added to the account, then the account's list becomes the list.
 * - Signing out: the list is cleared, so the next person on this browser starts empty.
 */
export function WishlistSync() {
  const { user } = useAccount();
  const userId = user === undefined ? undefined : (user?.id ?? null);
  const last = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (userId === undefined || last.current === userId) return;
    const before = last.current;
    last.current = userId;
    const store = useWishlistStore.getState();
    if (userId === null) {
      if (before) store.setAll([]); // was signed in, now isn't
      return;
    }
    (async () => {
      await useWishlistStore.persist.rehydrate();
      const local = useWishlistStore.getState().ids;
      // A product that's gone (404) must not block the rest.
      await Promise.allSettled(local.map(addWishlist));
      const ids = await listWishlistIds();
      useWishlistStore.getState().setAll(ids);
    })().catch(() => undefined);
  }, [userId]);

  return null;
}
