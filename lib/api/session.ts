"use client";

/**
 * Anonymous browsing session id, sent as X-Session-Id so the backend can tie views,
 * searches and orders together (recently viewed, personal recommendations, analytics).
 */
const KEY = "bazarify:sid";

export function sessionId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    let sid = window.localStorage.getItem(KEY);
    if (!sid) {
      sid = crypto.randomUUID();
      window.localStorage.setItem(KEY, sid);
    }
    return sid;
  } catch {
    return undefined;
  }
}

export function sessionHeaders(): Record<string, string> {
  const sid = sessionId();
  return sid ? { "X-Session-Id": sid } : {};
}
