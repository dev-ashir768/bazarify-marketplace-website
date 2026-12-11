"use client";

import { useEffect } from "react";

import { trackEvent } from "@/lib/api/events";

/** Records a product view (feeds "recently viewed", trending and ranking). Renders nothing. */
export function ProductViewTracker({ productId }: { productId: string }) {
  useEffect(() => {
    const source = document.referrer.includes("/search") ? "search" : document.referrer ? "other" : "direct";
    trackEvent("view", productId, {}, source);
  }, [productId]);
  return null;
}
