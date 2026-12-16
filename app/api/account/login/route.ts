import { NextResponse } from "next/server";

import { readJson, rejectForeign, startSession } from "@/lib/server/auth-route";
import { errorBody } from "@/lib/server/session";

export async function POST(req: Request) {
  const blocked = rejectForeign(req);
  if (blocked) return blocked;
  const body = await readJson<{ email?: string; password?: string; remember?: boolean }>(req);
  if (!body?.email || !body.password) return NextResponse.json(errorBody("bad_request", "Invalid request"), { status: 400 });
  return startSession(req, "/auth/login", { email: body.email, password: body.password }, body.remember !== false);
}
