import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { created, ok } from "@/lib/response";
import { authenticate } from "@/middleware/auth.middleware";
import { parseBody, publicRoute, route } from "@/middleware/route";
import {
  createPropertyRequest,
  downloadDocument,
  getWebsiteMe,
  listDocuments,
  listMyRequests,
  websiteLogin,
  websiteRegister,
} from "./website.service";
import { listPublicListings } from "./website.listings";
import { websiteContent } from "./website.content";
import { assertWebsiteOrigin, clearSessionCookie, endWebsiteSession, readWebsiteSession, setSessionCookie } from "./website.session";
import { documentDownloadBody, propertyRequestBody, websiteLoginBody, websiteRegisterBody } from "./website.validation";

// tam.com.qa calls these at /api/v1/website/... on its own address (nginx sends /api/v1/ here), so
// the sign-in cookie is the website's own. Answers use the API's usual envelope.

const signInRequest = (ctx: { ip: string; userAgent: string | null; client: import("@/lib/client-info").ClientInfo }) => ({
  ip: ctx.ip,
  userAgent: ctx.userAgent,
  client: ctx.client,
  deviceName: "Website",
});

// POST /api/v1/website/auth/register  { name, email, phone, password, consent: true, remember? }  -> 201 + cookie
export const websiteRegisterRoute = publicRoute(async (ctx) => {
  assertWebsiteOrigin(ctx.req);
  const body = await parseBody(ctx.req, websiteRegisterBody, { password: "WEAK_PASSWORD", consent: "CONSENT_REQUIRED" });
  const { session, member } = await websiteRegister(body, signInRequest(ctx), ctx.locale);
  return setSessionCookie(created({ member }), session.token, session.maxAgeSeconds);
});

// POST /api/v1/website/auth/login  { email, password, remember? }  -> member + cookie
export const websiteLoginRoute = publicRoute(async (ctx) => {
  assertWebsiteOrigin(ctx.req);
  const body = await parseBody(ctx.req, websiteLoginBody, { email: "INVALID_CREDENTIALS" });
  const { session, member } = await websiteLogin(body, signInRequest(ctx));
  return setSessionCookie(ok({ member }), session.token, session.maxAgeSeconds);
});

// POST /api/v1/website/auth/logout  -> always succeeds, clears the cookie
export const websiteLogoutRoute = publicRoute(
  async (ctx) => {
    assertWebsiteOrigin(ctx.req);
    await endWebsiteSession(ctx.req);
    return clearSessionCookie(ok({ loggedOut: true }));
  },
  { skipMaintenance: true },
);

// GET /api/v1/website/me  -> the signed-in visitor (401 AUTH_REQUIRED when not signed in)
export const websiteMeRoute = route(async ({ member }) => ok(await getWebsiteMe(member.id)));

// GET /api/v1/website/session  -> { user }: the signed-in visitor, or { user: null } for a guest. The website
// asks on every page; a guest is an answer, not an error (no 401 in the browser's console). A blocked
// account still gets its error, as from /me.
export const websiteSessionRoute = publicRoute(async ({ req }) => {
  try {
    const member = await authenticate(req);
    return ok({ user: await getWebsiteMe(member.id) });
  } catch (error) {
    if (error instanceof AppError && error.code === "AUTH_REQUIRED") return ok({ user: null });
    throw error;
  }
});

// GET /api/v1/website/requests  -> My requests, newest first
export const myRequestsRoute = route(async ({ member }) => ok(await listMyRequests(member.id)), { empty: [] });

// POST /api/v1/website/requests  { kind: "viewing", propertySlug, propertyName, preferredDate, timeSlot, message? }
//                               { kind: "enquiry", propertySlug, propertyName, message }
export const createRequestRoute = route(async (ctx) => {
  const body = await parseBody(ctx.req, propertyRequestBody);
  return created(await createPropertyRequest(ctx.member.id, body, { ip: ctx.ip, locale: ctx.locale }));
});

// GET /api/v1/website/listings  -> the properties on the website, in "Recommended" order. Read by the
// website's server (it keeps a copy for a minute, or until the dashboard says they changed); still
// answers in maintenance mode, so the website keeps its properties.
export const listingsRoute = publicRoute(async () => ok(await listPublicListings()), { skipMaintenance: true });

// GET /api/v1/website/content -> { sections, items, articles, lists, documents }: what the website shows
// besides the properties (the website keeps a copy and refreshes it when the dashboard saves)
export const contentRoute = publicRoute(async () => ok(await websiteContent()), { skipMaintenance: true });

// GET /api/v1/website/documents  -> the Company Profile page's documents
export const documentsRoute = publicRoute(async ({ locale }) => ok(await listDocuments(locale)), { empty: [] });

// POST /api/v1/website/documents/{key}/download  { name, email, phone }  -> the file
export const downloadRoute = publicRoute<{ key: string }>(async (ctx) => {
  assertWebsiteOrigin(ctx.req);
  const body = await parseBody(ctx.req, documentDownloadBody);
  const session = await readWebsiteSession(ctx.req);
  const file = await downloadDocument(String(ctx.params.key), body, { ip: ctx.ip, locale: ctx.locale, memberId: session?.member_id ?? null });
  const type = file.fileName.endsWith(".pdf") ? "application/pdf" : "application/octet-stream";
  return new NextResponse(new Uint8Array(file.content), {
    status: 200,
    headers: {
      "Content-Type": type,
      "Content-Length": String(file.content.length),
      "Content-Disposition": `attachment; filename="${file.fileName}"`,
    },
  });
});
