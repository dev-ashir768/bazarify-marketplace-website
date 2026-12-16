/**
 * Checkout and order tracking (browser-side; guests, cash on delivery).
 */
import { ACCOUNT_API } from "@/services/account.service";
import { api, type Schemas } from "@/lib/api/client";
import { sessionHeaders } from "@/lib/api/session";
import type { CartItem, PlaceOrderInput, PlacedOrder } from "@/types/order";

export type Quote = Schemas["QuoteOut"];
export type TrackedOrder = Schemas["OrderOut"];

const cartLines = (items: CartItem[]) =>
  items.map((i) => ({ variant_id: i.variantId, offer_id: i.offerId ?? null, quantity: i.quantity }));

/** Live prices, stock and delivery fee per vendor for the current cart. */
export function getQuote(items: CartItem[]): Promise<Quote> {
  return api<Quote>("/checkout/quote", { method: "POST", json: { items: cartLines(items) } });
}

/**
 * Places a COD order. `expectedTotal` is the total the customer saw: if prices moved since,
 * the backend refuses (409) instead of charging a different amount. `idempotencyKey` must be
 * the same on retries of one attempt, so a double click never creates two orders.
 */
export async function placeOrder(
  input: PlaceOrderInput & { expectedTotal?: string; idempotencyKey: string },
): Promise<PlacedOrder> {
  const { shipping } = input;
  // Through the account proxy: a signed-in shopper's order is linked to their account, a guest's isn't.
  const order = await api<Schemas["PlacedOrderOut"]>("/checkout/orders", {
    prefix: ACCOUNT_API,
    method: "POST",
    headers: { "Idempotency-Key": input.idempotencyKey, ...sessionHeaders() },
    json: {
      items: cartLines(input.items),
      payment_method: input.paymentMethod,
      expected_total: input.expectedTotal ?? null,
      customer: {
        name: `${shipping.firstName} ${shipping.lastName}`.trim(),
        phone: shipping.phone,
        email: shipping.email || null,
        address_line: shipping.address,
        city: shipping.city,
      },
    },
  });
  return { id: order.number, trackingToken: order.tracking_token ?? null };
}

/** Cities orders can be delivered to (checkout dropdown). */
export function getCheckoutCities(): Promise<Schemas["CitiesOut"]> {
  return api<Schemas["CitiesOut"]>("/checkout/cities");
}

/** Guest tracking: by the token from the confirmation link/email, or by order number + phone. */
export function trackOrder(number: string, auth: { token?: string; phone?: string }): Promise<TrackedOrder> {
  return api<TrackedOrder>("/orders/track", { query: { number, token: auth.token, phone: auth.phone } });
}
