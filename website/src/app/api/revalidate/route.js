import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { CONTENT_TAGS } from "@/lib/content";
import { LISTINGS_TAG } from "@/lib/listings";

// POST /api/revalidate { tags: ["listings", "site", "articles", "lists", "documents"] } with the X-Revalidate-Secret header: the Dashboard API
// calls this after a change, so the next visitor gets the new version instead of waiting a minute.

const TAGS = new Set([LISTINGS_TAG, ...CONTENT_TAGS]);
const digest = (v) => createHash("sha256").update(String(v)).digest();

export async function POST(req) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = req.headers.get("x-revalidate-secret");
  if (!secret || !given || !timingSafeEqual(digest(secret), digest(given))) {
    return NextResponse.json({ success: false, message: "Not allowed" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const tags = Array.isArray(body.tags) ? body.tags.filter((t) => TAGS.has(t)) : [];
  tags.forEach((t) => revalidateTag(t));
  return NextResponse.json({ success: true, data: { revalidated: tags } });
}
