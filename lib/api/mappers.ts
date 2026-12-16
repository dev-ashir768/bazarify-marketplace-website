/**
 * Backend responses -> the website's own types. Components only ever see the types in
 * @/types; if the API shape changes, this is the one file to update.
 */
import type { Schemas } from "@/lib/api/client";
import type {
  Category,
  Product,
  ProductImage,
  ProductVariant,
  ProductWithStore,
  RatingBreakdown,
  Review,
  Store,
} from "@/types/catalog";

const num = (v: string | number | null | undefined) => (v == null ? 0 : Number(v));

type ListItem = Schemas["ProductListItem"] | Schemas["SearchItem"];

function listImages(p: ListItem, alt: string): ProductImage[] {
  return p.image_url ? [{ url: p.image_url, alt }] : [];
}

/** Search results and recommendation rows: enough for a product card. */
export function mapListItem(p: ListItem): ProductWithStore {
  return {
    id: p.id,
    slug: p.slug,
    name: p.title,
    price: num(p.min_price),
    images: listImages(p, p.title),
    rating: { average: round1(p.rating_avg), count: p.review_count },
    soldCount: 0,
    category: p.category ? { name: p.category.name, path: p.category.path } : null,
    inStock: p.in_stock,
    description: "",
    features: [],
    store: null,
  };
}

function variantLabel(v: Schemas["VariantOut"]): string {
  const opts = Object.values(v.options ?? {}).filter(Boolean).map(String);
  return opts.length ? opts.join(" / ") : v.title || "Standard";
}

function offerStore(o: Schemas["OfferOut"]): Store {
  return o.store
    ? { id: o.store.id, slug: o.store.slug, name: o.store.name, city: o.store.city }
    : { id: o.provider.id, slug: "", name: o.provider.name };
}

/** Product page: every variant with its cheapest active offer. */
export function mapDetail(p: Schemas["ProductDetail"]): ProductWithStore {
  const offers = p.offers.filter((o) => o.is_active && o.price != null);
  const variants: ProductVariant[] = p.variants.flatMap((v) => {
    const best = offers
      .filter((o) => o.variant_id === v.id)
      .sort((a, b) => inStockFirst(a, b) || num(a.price) - num(b.price))[0];
    if (!best) return [];
    const compare = num(best.compare_at_price);
    return [
      {
        variantId: v.id,
        offerId: best.id,
        label: variantLabel(v),
        price: num(best.price),
        compareAtPrice: compare > num(best.price) ? compare : undefined,
        inStock: best.stock_status !== "out_of_stock" && best.stock_status !== "discontinued",
        store: offerStore(best),
      },
    ];
  });
  const first = variants.find((v) => v.inStock) ?? variants[0];

  const images: ProductImage[] = p.images.length
    ? p.images.map((img) => ({ url: img.urls.large ?? img.urls.detail ?? Object.values(img.urls)[0], alt: img.alt ?? p.title }))
    : p.image_url
      ? [{ url: p.image_url, alt: p.title }]
      : [];

  const specs = Object.entries({ ...p.attributes, ...p.specifications })
    .filter(([k, v]) => v != null && v !== "" && typeof v !== "object" && !isInternalAttr(k))
    .map(([k, v]) => ({ title: humanize(k), text: String(v) }));

  return {
    id: p.id,
    slug: p.slug,
    name: p.title,
    price: first?.price ?? num(p.min_price),
    compareAtPrice: first?.compareAtPrice,
    images,
    rating: { average: round1(p.rating_avg), count: p.review_count },
    soldCount: 0,
    category: p.category ? { name: p.category.name, path: p.category.path } : null,
    // Unique labels only — duplicate option text across variants must not produce React key clashes.
    sizes: (() => {
      const labels = [...new Set(variants.map((v) => v.label))];
      return labels.length > 1 ? labels : undefined;
    })(),
    variants,
    inStock: variants.some((v) => v.inStock),
    description: p.description ?? "",
    features: specs,
    store: first?.store ?? null,
  };
}

function inStockFirst(a: Schemas["OfferOut"], b: Schemas["OfferOut"]) {
  const out = (o: Schemas["OfferOut"]) => (o.stock_status === "out_of_stock" ? 1 : 0);
  return out(a) - out(b);
}

export function mapCategory(c: Schemas["CategoryWithCount"]): Category {
  return { id: c.id, slug: c.slug, path: c.path, name: c.name, parentId: c.parent_id, itemCount: c.product_count };
}

export function mapStore(s: Schemas["app__api__v1__public__stores__StoreOut"]): Store {
  return { id: s.id, slug: s.slug, name: s.name, city: s.city, itemCount: s.product_count };
}

export function mapReview(r: Schemas["ReviewOut"]): Review {
  return {
    id: r.id,
    productId: r.product_id,
    author: r.author,
    rating: r.rating,
    title: r.title,
    verified: r.verified_purchase,
    body: r.body,
    createdAt: r.created_at,
  };
}

/** Backend gives counts per star; the UI shows percentages. */
export function mapRating(s: Schemas["RatingSummary"]): RatingBreakdown {
  const counts = s.distribution as Record<string, number>;
  const total = s.review_count;
  const pct = (star: number) => (total ? Math.round(((counts[String(star)] ?? 0) / total) * 100) : 0);
  return {
    average: round1(s.rating_avg),
    total,
    distribution: { 5: pct(5), 4: pct(4), 3: pct(3), 2: pct(2), 1: pct(1) },
  };
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const humanize = (k: string) => k.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
/** Sync metadata stored in attributes (orio_type, etc.) — hide from storefront. */
const isInternalAttr = (k: string) => /^(orio|provider)_/i.test(k);

export type { Product };
