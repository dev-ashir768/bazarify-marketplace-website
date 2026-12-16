/**
 * Shopper account (browser-side). Everything goes through our own /api/account proxy, which keeps
 * the tokens in httpOnly cookies.
 */
import { api, ApiError, type Schemas } from "@/lib/api/client";

export const ACCOUNT_API = "/api/account";

export type Me = Schemas["UserOut"];
export type Address = Schemas["AddressOut"];
export type AddressInput = Schemas["AddressIn"];
export type AddressPatch = Schemas["AddressUpdateIn"];
export type OrderRow = Schemas["AdminOrderListItem"];

const call = <T>(path: string, init?: Parameters<typeof api>[1]) => api<T>(path, { prefix: ACCOUNT_API, ...init });

/** The signed-in shopper, or null for a guest. */
export async function getMe(): Promise<Me | null> {
  try {
    return await call<Me>("/users/profile");
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}

export const signInWithGoogle = (credential: string, nonce?: string) =>
  call<Me>("/google", { method: "POST", json: { credential, nonce } });

export const signInWithPassword = (email: string, password: string, remember = true) =>
  call<Me>("/login", { method: "POST", json: { email, password, remember } });

export const signUp = (input: { email: string; password: string; full_name?: string }) =>
  call<Me>("/register", { method: "POST", json: input });

export const signOut = () => call<void>("/logout", { method: "POST" });

export const updateProfile = (input: { full_name?: string | null; phone?: string | null }) =>
  call<Me>("/users/profile", { method: "PATCH", json: input });

export const changePassword = (input: { current_password?: string | null; new_password: string }) =>
  call<void>("/password", { method: "POST", json: input });

export const listAddresses = () => call<Address[]>("/users/addresses");
export const createAddress = (input: AddressInput) =>
  call<Address>("/users/addresses", { method: "POST", json: input });
export const updateAddress = (id: string, input: AddressPatch) =>
  call<Address>(`/users/addresses/${id}`, { method: "PATCH", json: input });
export const deleteAddress = (id: string) => call<void>(`/users/addresses/${id}`, { method: "DELETE" });

export const listMyOrders = () => call<OrderRow[]>("/users/orders");
export const getMyOrder = (number: string) =>
  call<Schemas["OrderOut"]>(`/users/orders/${encodeURIComponent(number)}`);

/** Saved products of the signed-in shopper (product ids). */
export const listWishlistIds = async () => (await call<{ id: string }[]>("/users/wishlist")).map((p) => p.id);
export const addWishlist = (productId: string) => call<void>(`/users/wishlist/${productId}`, { method: "PUT" });
export const removeWishlist = (productId: string) => call<void>(`/users/wishlist/${productId}`, { method: "DELETE" });
