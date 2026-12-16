import type { ProductVariant, ProductWithStore } from "@/types/catalog";
import type { CartItem } from "@/types/order";

/** The cart line for one variant of a product (product must come from the detail endpoint). */
export function toCartItem(
  product: ProductWithStore,
  variant: ProductVariant,
): Omit<CartItem, "key" | "quantity"> {
  return {
    productId: product.id,
    variantId: variant.variantId,
    offerId: variant.offerId,
    slug: product.slug,
    name: product.name,
    image: product.images[0]?.url ?? "",
    price: variant.price,
    size: product.sizes ? variant.label : undefined,
    storeName: variant.store?.name ?? "Bazarify",
    storeSlug: variant.store?.slug,
  };
}
