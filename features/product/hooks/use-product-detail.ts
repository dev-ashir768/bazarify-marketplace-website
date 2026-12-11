"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";

import { api, type Schemas } from "@/lib/api/client";
import { mapDetail } from "@/lib/api/mappers";
import { queryKeys } from "@/lib/query-keys";

const fetchDetail = async (slug: string) =>
  mapDetail(await api<Schemas["ProductDetail"]>(`/products/${encodeURIComponent(slug)}`));

/** Full product (variants, offers, images) in the browser: quick view, quick add, wishlist. */
export function useProductDetail(slug: string, enabled = true) {
  return useQuery({ queryKey: queryKeys.products.detail(slug), queryFn: () => fetchDetail(slug), enabled });
}

export function fetchProductDetail(client: QueryClient, slug: string) {
  return client.fetchQuery({ queryKey: queryKeys.products.detail(slug), queryFn: () => fetchDetail(slug) });
}
