/** Writing reviews (browser-side, signed-in shoppers). Reading them is public: see catalog.service. */
import { api, type Schemas } from "@/lib/api/client";

import { ACCOUNT_API } from "./account.service";

export type MyReview = Schemas["MyReviewOut"];

const call = <T>(path: string, init?: Parameters<typeof api>[1]) => api<T>(path, { prefix: ACCOUNT_API, ...init });

export const submitReview = (productId: string, data: { rating: number; title?: string; body: string }) =>
  call<MyReview>(`/products/${productId}/reviews`, {
    method: "POST",
    json: { rating: data.rating, title: data.title || null, body: data.body },
  });

export const uploadReviewImage = (reviewId: string, file: File) => {
  const form = new FormData();
  form.append("file", file);
  return call<Schemas["ReviewImageOut"]>(`/reviews/${reviewId}/images`, { method: "POST", body: form });
};

/** The shopper's own review of this product (any status), or null. */
export const getMyReview = (productId: string) => call<MyReview | null>(`/products/${productId}/reviews/mine`);

export const updateReview = (reviewId: string, data: { rating: number; title?: string; body: string }) =>
  call<MyReview>(`/reviews/${reviewId}`, {
    method: "PATCH",
    json: { rating: data.rating, title: data.title || null, body: data.body },
  });

export const deleteReview = (reviewId: string) => call<void>(`/reviews/${reviewId}`, { method: "DELETE" });

export const deleteReviewImage = (reviewId: string, imageId: string) =>
  call<void>(`/reviews/${reviewId}/images/${imageId}`, { method: "DELETE" });
