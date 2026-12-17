/**
 * Catalog data access for server components. Pages and components call these functions
 * only; the backend shape is translated in lib/api/mappers.ts.
 *
 * Tags pair with POST /api/revalidate (called by the API after admin catalog mutations).
 * Profiles (browse / product / shelf) live in next.config.ts → cacheLife.
 */
import { cacheLife, cacheTag } from "next/cache";

import { api, apiOrNull, type Schemas } from "@/lib/api/client";
import { fetchCatalog, SEARCH_PAGE_SIZE, type ProductFilters, type ProductPage } from "@/lib/api/catalog";
import { mapCategory, mapDetail, mapListItem, mapRating, mapReview, mapStore } from "@/lib/api/mappers";
export type { ProductFilters, ProductPage };
export { SEARCH_PAGE_SIZE };

import type {
  Banner,
  Category,
  HomeBanners,
  ProductWithStore,
  RatingBreakdown,
  Review,
  Store,
} from "@/types/catalog";

/** Search/browse. Without a query it lists the catalog (sorted by popularity by default). */
export async function searchCatalog(filters: ProductFilters = {}): Promise<ProductPage> {
  "use cache";
  cacheLife("browse");
  cacheTag("catalog");
  return fetchCatalog(filters);
}

/** Uncached: each request needs its own `search_id` for click analytics. */
export async function searchProducts(query: string, page = 1): Promise<ProductPage> {
  return fetchCatalog({ q: query, limit: SEARCH_PAGE_SIZE, offset: (page - 1) * SEARCH_PAGE_SIZE });
}

export async function getProductBySlug(slug: string): Promise<ProductWithStore | null> {
  "use cache";
  cacheLife("product");
  cacheTag("product", "catalog");
  const p = await apiOrNull<Schemas["ProductDetail"]>(`/products/${encodeURIComponent(slug)}`);
  return p ? mapDetail(p) : null;
}

export async function getRelatedProducts(productId: string): Promise<ProductWithStore[]> {
  "use cache";
  cacheLife("product");
  cacheTag("product", "catalog");
  const res = await api<Schemas["RecommendationsOut"]>(`/products/${productId}/related`, { query: { limit: 10 } });
  return res.items.map(mapListItem);
}

export async function getStores(): Promise<Store[]> {
  "use cache";
  cacheLife("shelf");
  cacheTag("stores");
  const res = await api<Schemas["StorePage"]>("/stores", { query: { limit: 100 } });
  return res.items.map(mapStore);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("shelf");
  cacheTag("categories");
  const res = await api<Schemas["CategoryWithCount"][]>("/categories", { query: { only_with_products: true } });
  return res.map(mapCategory);
}

export async function getProductReviews(
  productId: string,
): Promise<{ reviews: Review[]; breakdown: RatingBreakdown }> {
  "use cache";
  cacheLife("shelf");
  cacheTag("reviews");
  const res = await api<Schemas["ReviewPage"]>(`/products/${productId}/reviews`, {
    query: { sort: "helpful", limit: 6 },
  });
  return { reviews: res.items.map(mapReview), breakdown: mapRating(res.summary) };
}

async function fetchStorefrontBanners(): Promise<Schemas["StorefrontBanners"]> {
  "use cache";
  cacheLife("shelf");
  cacheTag("banners");
  return api<Schemas["StorefrontBanners"]>("/banners"); // a failure throws, and isn't cached
}

/** Home page banners from the admin portal. Empty slots stay empty (no fake artwork). */
export async function getHomeBanners(): Promise<HomeBanners> {
  const empty: HomeBanners = { hero: [], side: [[], []] };
  let res: Schemas["StorefrontBanners"];
  try {
    res = await fetchStorefrontBanners();
  } catch {
    return empty;
  }
  const map = (items: Schemas["BannerOut"][]): Banner[] =>
    items.map((b) => ({ id: b.id, image: b.image_url, alt: b.alt_text, href: b.link_url ?? undefined }));
  return {
    hero: map(res.hero),
    side: [map(res.side_top), map(res.side_bottom)],
  };
}

export async function getStore(slug: string): Promise<Store | null> {
  "use cache";
  cacheLife("shelf");
  cacheTag("stores");
  const res = await apiOrNull<Schemas["app__api__v1__public__stores__StoreOut"]>(`/stores/${encodeURIComponent(slug)}`);
  return res ? mapStore(res) : null;
}

export type PromotionShelf = { id: string; title: string; items: ProductWithStore[] };

/** Live promotions flagged "show on home" (e.g. "Ramadan Special"). Empty when none or on failure. */
export async function getPromotionShelves(): Promise<PromotionShelf[]> {
  "use cache";
  cacheLife("browse");
  cacheTag("promotions", "catalog");
  try {
    const shelves = await api<Schemas["PromotionShelf"][]>("/promotions/home");
    return shelves.map((s) => ({ id: s.id, title: s.title, items: s.items.map(mapListItem) }));
  } catch {
    return [];
  }
}
