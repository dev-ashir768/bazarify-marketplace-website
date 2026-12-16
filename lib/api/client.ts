import type { components } from "@/types/api";

export type Schemas = components["schemas"];

/**
 * Backend base URL. On the server we call the API directly; in the browser we go through
 * the `/api/v1` rewrite in next.config.ts, so there is no CORS and no API host in the bundle.
 */
const SERVER_API = (process.env.API_URL ?? "http://localhost:8003/api/v1").replace(/\/$/, "");
const base = () => (typeof window === "undefined" ? SERVER_API : "/api/v1");

/** Backend error shape: { error: { code, message, request_id, fields? } }. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>, 
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | boolean | string[] | null | undefined>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, String(v));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Abort hung API calls (slow VPS / cross-region) so RSC and client queries don't stick forever. */
const FETCH_TIMEOUT_MS = 15_000;

export async function api<T>(
  path: string,
  init: RequestInit & { query?: Query; json?: unknown; prefix?: string } = {},
): Promise<T> {
  const { query, json, headers, signal, prefix, ...rest } = init;
  // Prefer AbortSignal.any when both caller + timeout apply; timeout alone is fine for 99% of calls.
  const timed =
    signal && typeof AbortSignal.any === "function"
      ? AbortSignal.any([signal, AbortSignal.timeout(FETCH_TIMEOUT_MS)])
      : (signal ?? AbortSignal.timeout(FETCH_TIMEOUT_MS));
  const res = await fetch((prefix ?? base()) + withQuery(path, query), {
    ...rest,
    signal: timed,
    headers: {
      Accept: "application/json",
      ...(json !== undefined && { "Content-Type": "application/json" }),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = body?.error;
    throw new ApiError(res.status, err?.code ?? "http_error", err?.message ?? res.statusText, err?.fields);
  }
  return body as T;
}

/** null for 404, so pages can call notFound(). */
export async function apiOrNull<T>(path: string, init?: Parameters<typeof api>[1]): Promise<T | null> {
  try {
    return await api<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
