"use client";

import type { Schemas } from "@/lib/api/client";
import { sessionHeaders } from "@/lib/api/session";

type EventType = Schemas["EventType"];
type EventSource = Schemas["EventSource"];

const PENDING_CLICK_KEY = "bazarify:pending-click";

export type PendingClick = {
  productId: string;
  source: EventSource;
  context: Record<string, unknown>;
};

/**
 * Behaviour events for ranking and recommendations (fire-and-forget, never blocks the UI).
 * keepalive fetch so soft navigations don't cancel the request.
 */
export function trackEvent(
  type: EventType,
  productId: string,
  context: Record<string, unknown> = {},
  source: EventSource = "direct",
) {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({
    events: [{ event_type: type, product_id: productId, source, context }],
  });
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

/** Stash list-click attribution so PDP can retry if the click request was cancelled mid-nav. */
export function rememberListClick(productId: string, tracking: { source: EventSource; context?: Record<string, unknown> }) {
  try {
    const payload: PendingClick = {
      productId,
      source: tracking.source,
      context: tracking.context ?? {},
    };
    sessionStorage.setItem(PENDING_CLICK_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
  trackEvent("click", productId, tracking.context ?? {}, tracking.source);
}

/** On PDP: if we landed from a tracked list click, ensure the click event exists. */
export function flushPendingClick(productId: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = sessionStorage.getItem(PENDING_CLICK_KEY);
    if (!raw) return;
    sessionStorage.removeItem(PENDING_CLICK_KEY);
    const pending = JSON.parse(raw) as PendingClick;
    if (pending.productId !== productId) return;
    // Re-send click (ingest is append-only; duplicate clicks are fine for analytics counts)
    trackEvent("click", productId, pending.context, pending.source);
  } catch {
    // ignore
  }
}
