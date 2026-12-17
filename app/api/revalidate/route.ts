import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

/** Tags that catalog.service.ts attaches via cacheTag. Keep in sync with the API helper. */
const ALLOWED = new Set(["stores", "catalog", "categories", "banners", "promotions", "product", "reviews"]);

/**
 * On-demand Data Cache bust for the storefront. Called by marketplace-apis after admin
 * mutations (store hide, product edit, banners, …). Bearer token = REVALIDATE_SECRET.
 *
 * Uses expire: 0 so the next request waits for fresh data (needed when content must leave
 * the site immediately, e.g. a hidden store).
 */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body && typeof body === "object" && "tags" in body ? (body as { tags: unknown }).tags : null;
  if (!Array.isArray(raw) || raw.length === 0) {
    return NextResponse.json({ error: "tags must be a non-empty array" }, { status: 400 });
  }

  const tags = [...new Set(raw.filter((t): t is string => typeof t === "string" && ALLOWED.has(t)))];
  if (tags.length === 0) {
    return NextResponse.json({ error: "no allowed tags" }, { status: 400 });
  }

  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json({ revalidated: tags });
}
