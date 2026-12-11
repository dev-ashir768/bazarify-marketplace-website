"use client";

import type { Schemas } from "@/lib/api/client";
import { sessionHeaders } from "@/lib/api/session";

type EventType = Schemas["EventType"];
type EventSource = Schemas["EventSource"];

/**
 * Behaviour events for ranking and recommendations (fire-and-forget, never blocks the UI).
 * sendBeacon survives page navigation; fetch keepalive is the fallback.
 */
export function trackEvent(
  type: EventType,
  productId: string,
  context: Record<string, unknown> = {},
  source: EventSource = "direct",
) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ events: [{ event_type: type, product_id: productId, source, context }] });
  try {
    void fetch("/api/v1/events", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", ...sessionHeaders() },
      body,
    }).catch(() => {});
  } catch {
    // tracking must never break the page
  }
}
