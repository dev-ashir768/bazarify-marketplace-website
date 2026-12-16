import { NextResponse } from "next/server";

import {
  API_URL,
  errorBody,
  forwardHeaders,
  isSameOrigin,
  setSessionCookies,
  type TokenPair,
} from "@/lib/server/session";

/** Passes a backend error through unchanged (status, body, Retry-After). */
async function relayError(upstream: Response) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const retry = upstream.headers.get("retry-after");
  if (retry) headers["Retry-After"] = retry;
  return new NextResponse(await upstream.text(), { status: upstream.status, headers });
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export function rejectForeign(req: Request) {
  return isSameOrigin(req) ? null : NextResponse.json(errorBody("forbidden", "Forbidden"), { status: 403 });
}

/**
 * Exchanges credentials for tokens via `apiPath`, keeps them in httpOnly cookies and answers with
 * the shopper's profile (never the tokens).
 */
export async function startSession(req: Request, apiPath: string, body: unknown, persist: boolean) {
  const login = await fetch(`${API_URL}${apiPath}`, {
    method: "POST",
    headers: { ...forwardHeaders(req), "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!login.ok) return relayError(login);
  const tokens = (await login.json()) as TokenPair;
  const me = await fetch(`${API_URL}/users/profile`, {
    headers: { ...forwardHeaders(req), Authorization: `Bearer ${tokens.access_token}` },
    cache: "no-store",
  });
  if (!me.ok) return relayError(me);
  const res = NextResponse.json(await me.json());
  setSessionCookies(res, tokens, persist);
  return res;
}

export { relayError };
