"use client";

import { useEffect } from "react";

import { trackEvent } from "@/lib/api/events";
import type { Schemas } from "@/lib/api/client";

type EventSource = Schemas["EventSource"];

function sourceFromReferrer(referrer: string): EventSource {
  if (!referrer) return "direct";
  try {
    const path = new URL(referrer).pathname;
    if (path.includes("/search")) return "search";
    if (path === "/" || path === "") return "home";
    if (path.includes("/products/")) return "recommendation"; // related shelf on PDP
    return "other";
  } catch {
    return "other";
  }
}

/** Records a product view (feeds "recently viewed", trending and ranking). Renders nothing. */
export function ProductViewTracker({ productId }: { productId: string }) {
  useEffect(() => {
    trackEvent("view", productId, {}, sourceFromReferrer(document.referrer));
  }, [productId]);
  return null;
}
