import { NextResponse } from "next/server";

import { API_URL, errorBody, forwardHeaders } from "@/lib/server/session";
import { readJson, rejectForeign, relayError, startSession } from "@/lib/server/auth-route";

/** Creates the account, then signs the shopper in. */
export async function POST(req: Request) {
  const blocked = rejectForeign(req);
  if (blocked) return blocked;
  const body = await readJson<{ email?: string; password?: string; full_name?: string }>(req);
  if (!body?.email || !body.password) return NextResponse.json(errorBody("bad_request", "Invalid request"), { status: 400 });
  const created = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: { ...forwardHeaders(req), "Content-Type": "application/json" },
    body: JSON.stringify({ email: body.email, password: body.password, full_name: body.full_name || null }),
    cache: "no-store",
  });
  if (!created.ok) return relayError(created);
  return startSession(req, "/auth/login", { email: body.email, password: body.password }, true);
}
