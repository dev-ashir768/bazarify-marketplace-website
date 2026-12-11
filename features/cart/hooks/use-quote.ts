"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getQuote } from "@/services/order.service";
import type { CartItem, OrderTotals } from "@/types/order";

/** Backend quote for the cart; re-fetched whenever lines or quantities change. */
export function useQuote(items: CartItem[]) {
  const lines = items.map((i) => [i.variantId, i.quantity] as const);
  const query = useQuery({
    queryKey: ["checkout", "quote", lines],
    queryFn: () => getQuote(items),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  const q = query.data;
  const totals: OrderTotals | null = q
    ? {
        subtotal: Number(q.items_total),
        shipping: Number(q.delivery_total),
        tax: 0,
        total: Number(q.grand_total),
      }
    : null;
  /** variant id -> why it can't be ordered right now. */
  const problems = new Map((q?.problems ?? []).map((p) => [p.variant_id, p.reason]));
  return { ...query, totals, problems };
}
