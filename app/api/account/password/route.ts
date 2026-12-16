import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { readJson, rejectForeign, relayError } from "@/lib/server/auth-route";
import {
  ACCESS_COOKIE,
  API_URL,
  clearSessionCookies,
  errorBody,
  forwardHeaders,
  PERSIST_COOKIE,
  REFRESH_COOKIE,
  refreshTokens,
  setSessionCookies,
  type TokenPair,
} from "@/lib/server/session";

/**
 * Change the password, or set the first one for a Google sign-up. The backend signs every other
 * device out and returns fresh tokens for this one: they go into the cookies, not to the browser.
 */
export async function POST(req: Request) {
  const blocked = rejectForeign(req);
  if (blocked) return blocked;
  const body = await readJson<{ current_password?: string | null; new_password?: string }>(req);
  if (!body?.new_password) return NextResponse.json(errorBody("bad_request", "Invalid request"), { status: 400 });

  const jar = await cookies();
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  const persist = jar.get(PERSIST_COOKIE)?.value === "1";
  let access = jar.get(ACCESS_COOKIE)?.value;
  if (!access && refresh) access = (await refreshTokens(refresh))?.access_token;
  if (!access) {
    const res = NextResponse.json(errorBody("unauthorized", "Please sign in again"), { status: 401 });
    clearSessionCookies(res);
    return res;
  }
  const upstream = await fetch(`${API_URL}/users/password`, {
    method: "POST",
    headers: { ...forwardHeaders(req), "Content-Type": "application/json", Authorization: `Bearer ${access}` },
    body: JSON.stringify({ current_password: body.current_password ?? null, new_password: body.new_password }),
    cache: "no-store",
  });
  if (!upstream.ok) return relayError(upstream);
  const res = new NextResponse(null, { status: 204 });
  setSessionCookies(res, (await upstream.json()) as TokenPair, persist);
  return res;
}
