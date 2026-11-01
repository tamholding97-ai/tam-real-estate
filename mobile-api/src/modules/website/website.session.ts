import { randomUUID } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { env } from "@/config/env";
import type { Queryable } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hashToken, newRefreshToken } from "@/lib/secrets";
import { insertSession, revokeFamily } from "@/modules/auth/auth.repository";
import { withTransaction } from "@/lib/db";
import { findLiveSession } from "./website.repository";

// Website sign-in: an opaque token in an httpOnly cookie (scripts on the page can't read it), stored
// hashed in member_sessions with device_name "Website". No rotation: it's valid until it expires,
// the visitor signs out, or the dashboard blocks the account / sets a new password (which revoke it).

export const SESSION_COOKIE = "tam_session";
export const WEBSITE_DEVICE_NAME = "Website";
/** Without "Keep me signed in": the cookie ends with the browser, the server session after a day. */
const SHORT_SESSION_DAYS = 1;

export async function startWebsiteSession(memberId: string, remember: boolean, q: Queryable) {
  const token = newRefreshToken();
  const familyId = randomUUID();
  const days = remember ? env().WEBSITE_SESSION_DAYS : SHORT_SESSION_DAYS;
  await insertSession({ memberId, familyId, tokenHash: hashToken(token), deviceName: WEBSITE_DEVICE_NAME, deviceId: null, days }, q);
  return { token, familyId, maxAgeSeconds: remember ? days * 86_400 : null };
}

/** The member and sign-in a cookie belongs to, or null (unknown, signed out, expired). */
export async function readWebsiteSession(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;
  return findLiveSession(hashToken(token));
}

export async function endWebsiteSession(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return;
  await withTransaction(async (tx) => {
    const session = await findLiveSession(hashToken(token));
    if (session) await revokeFamily(session.family_id, "logout", tx);
  });
}

const secure = () => process.env.NODE_ENV === "production";

export function setSessionCookie(res: NextResponse, token: string, maxAgeSeconds: number | null) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: secure(),
    sameSite: "lax",
    path: "/",
    ...(maxAgeSeconds ? { maxAge: maxAgeSeconds } : {}),
  });
  return res;
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}

/**
 * Forms that use (or create) the cookie must come from the website itself: the browser sends the
 * page's address in Origin, and another site can't fake it. Stops other sites sending requests in a
 * signed-in visitor's name (CSRF), on top of the cookie's SameSite=Lax.
 */
export function assertWebsiteOrigin(req: NextRequest) {
  const origin = req.headers.get("origin")?.replace(/\/$/, "");
  if (!origin || !env().WEBSITE_ORIGINS.includes(origin)) {
    throw new AppError("ORIGIN_NOT_ALLOWED", "This request must come from the website.");
  }
}
