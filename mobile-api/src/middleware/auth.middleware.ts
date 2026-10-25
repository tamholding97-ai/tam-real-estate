import type { NextRequest } from "next/server";
import { Errors } from "@/lib/errors";
import { verifyAccessToken } from "@/lib/jwt";
import { findAuthMemberById } from "@/modules/auth/auth.repository";
import { inactiveError } from "@/modules/auth/auth.service";
import type { AuthMember } from "@/modules/auth/auth.types";
import { readWebsiteSession } from "@/modules/website/website.session";

/**
 * Who is calling: the app's bearer access token, or (no Authorization header) the website's sign-in
 * cookie. The member's status is read on every request, so suspending or deactivating a member in the
 * dashboard takes effect immediately.
 */
export async function authenticate(req: NextRequest): Promise<AuthMember> {
  const header = req.headers.get("authorization") ?? "";
  if (!header) return authenticateWebsite(req);
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) throw Errors.authRequired();

  const { memberId, sessionFamily } = await verifyAccessToken(token);
  const member = await findAuthMemberById(memberId);
  if (!member) throw Errors.tokenInvalid();
  // Only active members can use the app; a change in the dashboard takes effect immediately
  const blocked = inactiveError(member.status, 401);
  if (blocked) throw blocked;
  return { ...member, sessionFamily, via: "bearer" };
}

/** tam.com.qa: the httpOnly session cookie (signed out, expired or revoked: AUTH_REQUIRED). */
async function authenticateWebsite(req: NextRequest): Promise<AuthMember> {
  const session = await readWebsiteSession(req);
  if (!session) throw Errors.authRequired();
  const member = await findAuthMemberById(session.member_id);
  if (!member) throw Errors.authRequired();
  const blocked = inactiveError(member.status, 401);
  if (blocked) throw blocked;
  return { ...member, sessionFamily: session.family_id, via: "cookie" };
}
