import type { ShippingDetails } from "@/schemas/checkout.schema";

export type { ShippingDetails };

export type CartItem = {
  /** One line per variant. */
  key: string;
  productId: string;
  /** What the backend sells: the variant, and the vendor offer it was priced from. */
  variantId: string;
  offerId?: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  size?: string;
  storeName: string;
  /** For the "Sold by" link; missing on lines added before links existed. */
  storeSlug?: string;
  quantity: number;
};

export type PaymentMethod = "cod";

export type OrderTotals = {
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
};

export type PlaceOrderInput = {
  items: CartItem[];
  shipping: ShippingDetails;
  paymentMethod: PaymentMethod;
};

export type PlacedOrder = {
  /** Order number, e.g. BZ-24-000123. */
  id: string;
  /** Lets a guest open the order's tracking page without their phone number. */
  trackingToken: string | null;
};
