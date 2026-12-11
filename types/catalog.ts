export type Store = {
  id: string;
  slug: string;
  name: string;
  city?: string | null;
  itemCount?: number;
};

export type Category = {
  id: string;
  slug: string;
  /** "fashion/watches" — what search filters on (includes subcategories). */
  path: string;
  name: string;
  parentId: string | null;
  itemCount?: number;
};

/** One buyable option of a product (size/colour) with the offer we sell it through. */
export type ProductVariant = {
  variantId: string;
  offerId: string;
  label: string;
  price: number;
  compareAtPrice?: number;
  inStock: boolean;
  store: Store | null;
};

export type ProductImage = {
  url: string;
  alt: string;
};

export type ProductRating = {
  average: number;
  count: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  /** Current selling price in PKR. */
  price: number;
  /** Original price in PKR, before discount. Omitted when not discounted. */
  compareAtPrice?: number;
  images: ProductImage[];
  rating: ProductRating;
  /** Not tracked by the backend yet; 0 hides the "sold" label. */
  soldCount: number;
  category: { name: string; path: string } | null;
  brand: string | null;
  /** Labels of the variants, when there is more than one to choose from. */
  sizes?: string[];
  /** Filled on the product page (detail); list items don't carry them. */
  variants?: ProductVariant[];
  inStock: boolean;
  description: string;
  features: { title?: string; text: string }[];
  careInstructions?: string;
  disclaimer?: string;
};

/** Product with the store selling it (known on the product page; list items may not have it). */
export type ProductWithStore = Product & { store: Store | null };

export type Review = {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title?: string | null;
  verified?: boolean;
  body: string;
  createdAt: string;
};

export type RatingBreakdown = {
  average: number;
  total: number;
  /** Percentage of reviews per star, keyed 1–5. */
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
};

export type Banner = {
  id: string;
  image: string;
  alt: string;
  /** Site path ("/search?q=…") or external https URL; no link when absent. */
  href?: string;
};

export type HomeBanners = { hero: Banner[]; side: [Banner[], Banner[]] };
