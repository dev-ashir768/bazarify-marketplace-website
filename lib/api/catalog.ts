import { api, type Schemas } from "@/lib/api/client";
import { mapListItem } from "@/lib/api/mappers";
import type { ProductWithStore } from "@/types/catalog";

/** Shared with search UI (safe for client + server imports). */
export const SEARCH_PAGE_SIZE = 48;

export type ProductFilters = {
  q?: string;
  category?: string | null;
  store?: string | null;
  minPrice?: number;
  maxPrice?: number;
  sort?: "relevance" | "price_asc" | "price_desc" | "newest" | "rating" | "popularity";
  diversify?: "category" | null;
  limit?: number;
  offset?: number;
};

export type ProductPage = {
  items: ProductWithStore[];
  total: number;
  maxPrice: number | null;
  /** Present when `q` was set; send back on click as `context.search_id`. */
  searchId: string | null;
};

/** Search/browse request; usable on the server and in the browser (no caching here). */
export async function fetchCatalog(f: ProductFilters, headers?: HeadersInit): Promise<ProductPage> {
  const res = await api<Schemas["SearchResponse"]>("/products/search", {
    query: {
      q: f.q,
      category: f.category,
      store: f.store,
      min_price: f.minPrice,
      max_price: f.maxPrice,
      sort: f.sort ?? (f.q ? "relevance" : "popularity"),
      diversify: f.diversify ?? undefined,
      facets: true,
      limit: f.limit ?? 24,
      offset: f.offset ?? 0,
    },
    headers,
  });
  return {
    items: res.items.map(mapListItem),
    total: res.total,
    maxPrice: res.facets?.price?.max != null ? Number(res.facets.price.max) : null,
    searchId: res.search_id ?? null,
  };
}

