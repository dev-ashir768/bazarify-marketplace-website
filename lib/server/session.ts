import type { NextResponse } from "next/server";

/**
 * Shopper session (backend-for-frontend).
 *
 * The browser never sees API tokens: they live in httpOnly cookies set by our own route
 * handlers under /api/account. Calls that need the signed-in shopper go through
 * /api/account/<api path>, which adds the access token server-side and refreshes it when it expires.
 * (Cookie names differ from the portal's: on localhost both apps share cookies across ports.)
 */
export const API_URL = (process.env.API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

export const ACCESS_COOKIE = "bzs_at";
export const REFRESH_COOKIE = "bzs_rt";
/** Set when "keep me signed in" is on: the refresh cookie survives browser restarts. */
export const PERSIST_COOKIE = "bzs_persist";

const ACCESS_MAX_AGE = 15 * 60; // backend access tokens last 15 min
const REFRESH_MAX_AGE = 30 * 24 * 3600; // backend refresh tokens last 30 days

export type TokenPair = { access_token: string; refresh_token: string };

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setSessionCookies(res: NextResponse, tokens: TokenPair, persist: boolean) {
  res.cookies.set(ACCESS_COOKIE, tokens.access_token, { ...base, maxAge: ACCESS_MAX_AGE });
  res.cookies.set(REFRESH_COOKIE, tokens.refresh_token, persist ? { ...base, maxAge: REFRESH_MAX_AGE } : base);
  if (persist) res.cookies.set(PERSIST_COOKIE, "1", { ...base, maxAge: REFRESH_MAX_AGE });
  else res.cookies.set(PERSIST_COOKIE, "", { ...base, maxAge: 0 });
}

export function clearSessionCookies(res: NextResponse) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, PERSIST_COOKIE]) {
    res.cookies.set(name, "", { ...base, maxAge: 0 });
  }
}

/** Request id and user agent for the backend's logs. */
export function forwardHeaders(req: Request): Record<string, string> {
  const out: Record<string, string> = { Accept: "application/json" };
  const rid = req.headers.get("x-request-id");
  if (rid) out["X-Request-ID"] = rid;
  const ua = req.headers.get("user-agent");
  if (ua) out["User-Agent"] = ua;
  const ip = req.headers.get("x-forwarded-for");
  if (ip) out["X-Forwarded-For"] = ip;
  return out;
}

/**
 * Cookies are sent on cross-site requests when the user follows a link (SameSite=Lax), so every
 * state-changing handler also checks that a browser's Origin is this site.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // not a browser cross-site request
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function doRefresh(refreshToken: string): Promise<TokenPair | null> {
  const r = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
  });
  if (!r.ok) return null;
  return (await r.json()) as TokenPair;
}

/**
 * Refresh tokens are single-use (rotated). A page fires several API calls at once; when the
 * access token has expired they would all refresh with the same refresh token, and the backend
 * treats the 2nd use as theft. So one refresh per token runs, and its result is shared with
 * every request that arrives with that token for a short while.
 */
const inflight = new Map<string, Promise<TokenPair | null>>();
const SHARE_MS = 30_000;

export function refreshTokens(refreshToken: string): Promise<TokenPair | null> {
  const existing = inflight.get(refreshToken);
  if (existing) return existing;
  const p = doRefresh(refreshToken).catch(() => null);
  inflight.set(refreshToken, p);
  setTimeout(() => inflight.delete(refreshToken), SHARE_MS);
  return p;
}

/** Same JSON error shape the backend uses, for errors produced by the BFF itself. */
export function errorBody(code: string, message: string) {
  return { error: { code, message, request_id: null } };
}
