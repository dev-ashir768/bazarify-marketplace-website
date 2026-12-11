"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { browserStorage } from "@/lib/browser-storage";
import type { CartItem, OrderTotals } from "@/types/order";

export const cartKey = (variantId: string) => variantId;

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "key" | "quantity">, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, quantity = 1) =>
        set((state) => {
          const key = cartKey(item.variantId);
          const existing = state.items.find((i) => i.key === key);
          return {
            items: existing
              ? state.items.map((i) => (i.key === key ? { ...i, quantity: i.quantity + quantity } : i))
              : [...state.items, { ...item, key, quantity }],
          };
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items.map((i) => (i.key === key ? { ...i, quantity: Math.max(1, quantity) } : i)),
        })),
      remove: (key) => set((state) => ({ items: state.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "bazarify:cart",
      // v2: lines carry backend variant ids; older (mock) carts can't be ordered, so drop them.
      version: 2,
      migrate: () => ({ items: [] }),
      storage: createJSONStorage(browserStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);

export const selectCartCount = (state: CartState) =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);

/** Estimate from cart prices; checkout replaces it with the backend quote (delivery per vendor). */
export function calculateTotals(items: CartItem[]): OrderTotals {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { subtotal, shipping: 0, tax: 0, total: subtotal };
}
