import { NextResponse } from "next/server";

import { readJson, rejectForeign, startSession } from "@/lib/server/auth-route";
import { errorBody } from "@/lib/server/session";

/** "Continue with Google": the ID token from Google's button -> our session cookies + profile. */
export async function POST(req: Request) {
  const blocked = rejectForeign(req);
  if (blocked) return blocked;
  const body = await readJson<{ credential?: string; nonce?: string }>(req);
  if (!body?.credential) return NextResponse.json(errorBody("bad_request", "Invalid request"), { status: 400 });
  return startSession(req, "/auth/google", { credential: body.credential, nonce: body.nonce ?? null }, true);
}
