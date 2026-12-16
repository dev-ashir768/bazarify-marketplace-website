"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { browserStorage } from "@/lib/browser-storage";

type WishlistState = {
  ids: string[];
  toggle: (productId: string) => void;
  remove: (productId: string) => void;
  /** Replace the whole list (used when it is synced with the account). */
  setAll: (ids: string[]) => void;
};

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (productId) =>
        set((state) => ({
          ids: state.ids.includes(productId)
            ? state.ids.filter((id) => id !== productId)
            : [...state.ids, productId],
        })),
      setAll: (ids) => set({ ids: [...new Set(ids)] }),
      remove: (productId) => set((state) => ({ ids: state.ids.filter((id) => id !== productId) })),
    }),
    {
      name: "bazarify:wishlist",
      // v2: ids are backend product ids; the old mock ids would never load.
      version: 2,
      migrate: () => ({ ids: [] }),
      storage: createJSONStorage(browserStorage),
      partialize: (state) => ({ ids: state.ids }),
      skipHydration: true,
    },
  ),
);
