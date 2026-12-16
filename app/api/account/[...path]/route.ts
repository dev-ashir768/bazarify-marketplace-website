import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { rejectForeign } from "@/lib/server/auth-route";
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
 * /api/account/<path> -> <API_URL>/<path>, with the shopper's access token when signed in (and
 * without one when not: checkout works for guests). On 401 the token is refreshed once and the
 * call retried. Only the paths below are reachable: token-issuing endpoints have their own
 * handlers, and nothing else of the API is exposed through here.
 */
const ALLOWED = [
  /^users\/(profile|addresses|orders|wishlist)(\/|$)/,
  /^checkout\/(quote|orders|cities)$/,
  /^orders\/track$/,
  /^products\/[0-9a-f-]{36}\/reviews(\/mine)?$/,
  /^reviews\/[0-9a-f-]{36}$/,
  /^reviews\/[0-9a-f-]{36}\/images(\/[0-9a-f-]{36})?$/,
  /^auth\/(forgot-password|reset-password)$/,
];
const PASS_REQUEST = ["content-type", "if-none-match", "idempotency-key", "x-session-id"];
const PASS_RESPONSE = ["content-type", "cache-control", "etag", "retry-after", "x-request-id"];

type Ctx = { params: Promise<{ path: string[] }> };

async function handle(req: NextRequest, ctx: Ctx) {
  const parts = (await ctx.params).path;
  const path = parts.map(encodeURIComponent).join("/");
  if (!ALLOWED.some((re) => re.test(path))) {
    return NextResponse.json(errorBody("not_found", "Not found"), { status: 404 });
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    const blocked = rejectForeign(req);
    if (blocked) return blocked;
  }
  const url = `${API_URL}/${path}${req.nextUrl.search}`;
  const jar = await cookies();
  let access = jar.get(ACCESS_COOKIE)?.value;
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  const persist = jar.get(PERSIST_COOKIE)?.value === "1";
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();

  const headers: Record<string, string> = forwardHeaders(req);
  for (const h of PASS_REQUEST) {
    const v = req.headers.get(h);
    if (v) headers[h] = v;
  }
  const call = (token: string | undefined) =>
    fetch(url, {
      method: req.method,
      headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });

  let rotated: TokenPair | null = null;
  if (!access && refresh) {
    rotated = await refreshTokens(refresh);
    access = rotated?.access_token;
  }
  let upstream = await call(access);
  if (upstream.status === 401 && refresh && !rotated) {
    rotated = await refreshTokens(refresh);
    if (rotated) upstream = await call(rotated.access_token);
  }

  const out = new Headers();
  for (const h of PASS_RESPONSE) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  const res = new NextResponse(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: out });
  if (rotated) setSessionCookies(res, rotated, persist);
  else if (upstream.status === 401 && (access || refresh)) clearSessionCookies(res); // session is over
  return res;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
