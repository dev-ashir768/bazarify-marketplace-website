/**
 * Catalog data access for server components. Pages and components call these functions
 * only; the backend shape is translated in lib/api/mappers.ts.
 */
import { cacheLife } from "next/cache";

import { api, apiOrNull, type Schemas } from "@/lib/api/client";
import { fetchCatalog, type ProductFilters, type ProductPage } from "@/lib/api/catalog";
import { mapCategory, mapDetail, mapListItem, mapRating, mapReview, mapStore } from "@/lib/api/mappers";
export type { ProductFilters, ProductPage };

import { fallbackBanners } from "@/config/banners";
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
  cacheLife("minutes");
  return fetchCatalog(filters);
}

export const SEARCH_PAGE_SIZE = 48;

export async function searchProducts(query: string, page = 1): Promise<ProductPage> {
  return searchCatalog({ q: query, limit: SEARCH_PAGE_SIZE, offset: (page - 1) * SEARCH_PAGE_SIZE });
}

export async function getProductBySlug(slug: string): Promise<ProductWithStore | null> {
  "use cache";
  cacheLife("minutes");
  const p = await apiOrNull<Schemas["ProductDetail"]>(`/products/${encodeURIComponent(slug)}`);
  return p ? mapDetail(p) : null;
}

export async function getRelatedProducts(productId: string): Promise<ProductWithStore[]> {
  "use cache";
  cacheLife("minutes");
  const res = await api<Schemas["RecommendationsOut"]>(`/products/${productId}/related`, { query: { limit: 10 } });
  return res.items.map(mapListItem);
}

export async function getStores(): Promise<Store[]> {
  "use cache";
  cacheLife("hours");
  const res = await api<Schemas["StorePage"]>("/stores", { query: { limit: 100 } });
  return res.items.map(mapStore);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  const res = await api<Schemas["CategoryOut"][]>("/categories");
  return res.map(mapCategory);
}

export async function getProductReviews(
  productId: string,
): Promise<{ reviews: Review[]; breakdown: RatingBreakdown }> {
  "use cache";
  cacheLife("minutes");
  const res = await api<Schemas["ReviewPage"]>(`/products/${productId}/reviews`, {
    query: { sort: "helpful", limit: 6 },
  });
  return { reviews: res.items.map(mapReview), breakdown: mapRating(res.summary) };
}

async function fetchStorefrontBanners(): Promise<Schemas["StorefrontBanners"]> {
  "use cache";
  cacheLife("minutes");
  return api<Schemas["StorefrontBanners"]>("/banners"); // a failure throws, and isn't cached
}

/**
 * Home page banners managed in the admin portal. A slot with nothing uploaded (or an API that
 * can't be reached) keeps the built-in artwork, so the home page never shows an empty slider.
 */
export async function getHomeBanners(): Promise<HomeBanners> {
  let res: Schemas["StorefrontBanners"];
  try {
    res = await fetchStorefrontBanners();
  } catch {
    return fallbackBanners;
  }
  const map = (items: Schemas["BannerOut"][]): Banner[] =>
    items.map((b) => ({ id: b.id, image: b.image_url, alt: b.alt_text, href: b.link_url ?? undefined }));
  const pick = (items: Schemas["BannerOut"][], fallback: Banner[]) => (items.length ? map(items) : fallback);
  return {
    hero: pick(res.hero, fallbackBanners.hero),
    side: [pick(res.side_top, fallbackBanners.side[0]), pick(res.side_bottom, fallbackBanners.side[1])],
  };
}
