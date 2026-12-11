/** Central place for every internal URL, so links never get hard-coded. */
export const routes = {
  home: "/",
  product: (slug: string) => `/products/${slug}`,
  cart: "/cart",
  checkoutSuccess: (orderNumber: string, token?: string | null) =>
    `/checkout/success?order=${encodeURIComponent(orderNumber)}${token ? `&token=${encodeURIComponent(token)}` : ""}`,
  wishlist: "/wishlist",
  search: (query?: string) => (query ? `/search?q=${encodeURIComponent(query)}` : "/search"),
  trackOrder: "/track-order",
  trackOrderFor: (orderNumber: string, token?: string | null) =>
    `/track-order?number=${encodeURIComponent(orderNumber)}${token ? `&token=${encodeURIComponent(token)}` : ""}`,
  returns: "#",
  shipping: "#",
  terms: "#",
  privacy: "#",
  refund: "#",
  cookies: "#",
} as const;
