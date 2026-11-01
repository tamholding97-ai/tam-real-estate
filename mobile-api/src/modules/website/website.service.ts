import { readFile } from "node:fs/promises";
import path from "node:path";
import { TIMEZONE } from "@/config/brand";
import type { Locale } from "@/config/constants";
import { env } from "@/config/env";
import { isUniqueViolation, withTransaction } from "@/lib/db";
import { AppError, Errors } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { hitRateLimit } from "@/lib/rate-limit";
import { findMemberByEmail, findMemberConflict, markSignedIn } from "@/modules/auth/auth.repository";
import { inactiveError, recordSignIn, type SignInRequest } from "@/modules/auth/auth.service";
import {
  clearFailedLogins,
  findActiveDocument,
  findLock,
  findWebsiteProfile,
  insertDocumentRequest,
  insertPropertyRequest,
  insertWebsiteMember,
  listActiveDocuments,
  listMemberRequests,
  markDocumentRequestEmailed,
  markRequestEmailed,
  registerFailedLogin,
  type PropertyRequestRow,
} from "./website.repository";
import { startWebsiteSession } from "./website.session";
import { sendDownloadEmail, sendRequestEmail } from "./website.emails";
import { findTimeSlot, findVisibleListing } from "./website.listings";
import type { DocumentDownloadBody, PropertyRequestBody, WebsiteLoginBody, WebsiteRegisterBody } from "./website.validation";

/** Brief §3: 8 wrong passwords in a row lock sign-in for 10 minutes. */
export const LOCK_AFTER_FAILURES = 8;
export const LOCK_MINUTES = 10;
const MINUTE = 60_000;

function limit(key: string, max: number, windowMinutes: number) {
  if (hitRateLimit(key, max, windowMinutes * MINUTE)) throw Errors.tooManyAttempts();
}

const invalidCredentials = () => new AppError("INVALID_CREDENTIALS", "Invalid credentials. Please check your details and try again.");
const locked = (secondsLeft = LOCK_MINUTES * 60) =>
  new AppError("ACCOUNT_LOCKED", `Too many wrong passwords. Try again in ${Math.max(1, Math.ceil(secondsLeft / 60))} minutes.`);

// ---------------------------------------------------------------- account

export async function getWebsiteMe(memberId: string) {
  const row = await findWebsiteProfile(memberId);
  if (!row) throw Errors.tokenInvalid();
  return { id: row.id, name: row.name, email: row.email, phone: row.phone, createdAt: row.created_at.toISOString() };
}

/** Create account: active straight away (no code), consent recorded, signed in. */
/** `locale`: the website's language they signed up in (the team replies in it) */
export async function websiteRegister(input: WebsiteRegisterBody, req: SignInRequest, locale: Locale) {
  limit(`web-register:${req.ip}`, 20, 10);
  const taken = await findMemberConflict(input.email, input.phone);
  if (taken.email) throw new AppError("EMAIL_ALREADY_EXISTS", "An account with this email already exists");
  if (taken.phone) throw new AppError("PHONE_ALREADY_EXISTS", "An account with this mobile number already exists");
  const passwordHash = await hashPassword(input.password);

  const session = await withTransaction(async (tx) => {
    const memberId = await insertWebsiteMember({ name: input.name, email: input.email, phone: input.phone, passwordHash, locale }, tx).catch((error) => {
      if (isUniqueViolation(error)) {
        const index = (error as { constraint?: string }).constraint;
        throw index === "members_phone_unique"
          ? new AppError("PHONE_ALREADY_EXISTS", "An account with this mobile number already exists")
          : new AppError("EMAIL_ALREADY_EXISTS", "An account with this email already exists");
      }
      throw error;
    });
    const started = await startWebsiteSession(memberId, input.remember, tx);
    await markSignedIn(memberId, tx);
    await recordSignIn(req, { method: "register", memberId, email: input.email, phone: input.phone, success: true, familyId: started.familyId }, tx);
    return { ...started, memberId };
  });
  return { session, member: await getWebsiteMe(session.memberId) };
}

/** Sign in with email + password; 8 wrong passwords in a row lock it for 10 minutes. */
export async function websiteLogin(input: WebsiteLoginBody, req: SignInRequest) {
  limit(`web-login:${req.ip}`, 50, 15);
  const member = await findMemberByEmail(input.email);
  const fail = async (error: AppError) => {
    await recordSignIn(req, { method: "password", memberId: member?.id ?? null, email: input.email, success: false, failureCode: error.code });
    return error;
  };

  if (member) {
    const lock = await findLock(member.id);
    if (lock?.locked) throw await fail(locked(lock.seconds_left));
  }
  // Always runs bcrypt, so an unknown email takes as long as a wrong password
  const valid = await verifyPassword(input.password, member?.password_hash);
  if (!member || !valid) {
    const nowLocked = member ? await registerFailedLogin(member.id, LOCK_AFTER_FAILURES, LOCK_MINUTES) : false;
    throw await fail(nowLocked ? locked() : invalidCredentials());
  }
  const blocked = inactiveError(member.status);
  if (blocked) throw await fail(blocked);

  const session = await withTransaction(async (tx) => {
    await clearFailedLogins(member.id, tx);
    const started = await startWebsiteSession(member.id, input.remember, tx);
    await markSignedIn(member.id, tx);
    await recordSignIn(req, { method: "password", memberId: member.id, email: member.email, phone: member.phone, success: true, familyId: started.familyId }, tx);
    return started;
  });
  return { session, member: await getWebsiteMe(member.id) };
}

// ---------------------------------------------------------------- viewing requests and enquiries

/** VR-000042 / EN-000042: what the team and the visitor quote on the phone. */
const refOf = (row: Pick<PropertyRequestRow, "kind" | "ref_no">) => `${row.kind === "viewing" ? "VR" : "EN"}-${String(row.ref_no).padStart(6, "0")}`;

/** What the visitor sees in My requests: received / in progress / closed (never the internal stage). */
const STATUS_OF: Record<string, "received" | "in_progress" | "closed"> = {
  new: "received",
  contacted: "in_progress",
  scheduled: "in_progress",
  closed: "closed",
};

function toPublicRequest(row: PropertyRequestRow) {
  return {
    id: row.id,
    ref: refOf(row),
    kind: row.kind,
    propertySlug: row.property_slug,
    propertyName: row.property_name,
    preferredDate: row.preferred_date,
    timeSlot: row.time_slot,
    message: row.message,
    status: STATUS_OF[row.stage] ?? "received",
    createdAt: row.created_at.toISOString(),
  };
}

/** Today in Qatar, as YYYY-MM-DD (a viewing can't be asked for an earlier day). */
const todayInBusinessZone = () => new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());

export async function createPropertyRequest(memberId: string, input: PropertyRequestBody, ctx: { ip: string; locale: Locale }) {
  limit(`web-request:${memberId}`, 20, 60);
  if (input.kind === "viewing") {
    const valid = !Number.isNaN(Date.parse(`${input.preferredDate}T00:00:00Z`));
    if (!valid) throw new AppError("VALIDATION_ERROR", "preferredDate: Invalid date");
    if (input.preferredDate < todayInBusinessZone()) throw new AppError("DATE_IN_PAST", "Choose today or a later date.");
  }
  // The viewing times are a drop-down list edited in the dashboard: only the ones turned on
  const slot = input.kind === "viewing" ? await findTimeSlot(input.timeSlot) : null;
  if (input.kind === "viewing" && !slot) throw new AppError("VALIDATION_ERROR", "timeSlot: Choose a time of day");
  const member = await findWebsiteProfile(memberId);
  if (!member) throw Errors.tokenInvalid();
  // Only properties on the website now; the name is kept as the website showed it in English
  const listing = await findVisibleListing(input.propertySlug);
  if (!listing) throw new AppError("PROPERTY_NOT_FOUND", "This property is no longer on the website.");

  const row = (await insertPropertyRequest({
    memberId,
    kind: input.kind,
    listingId: listing.id,
    propertySlug: input.propertySlug,
    propertyName: listing.name_en,
    preferredDate: input.kind === "viewing" ? input.preferredDate : null,
    timeSlot: input.kind === "viewing" ? input.timeSlot : null,
    message: input.message ?? null,
    locale: ctx.locale,
    ip: ctx.ip,
  }))!;

  // The request is saved either way; a mail problem only shows as "not emailed" in the dashboard
  const mail = await sendRequestEmail({
    ref: refOf(row),
    kind: row.kind,
    propertyName: row.property_name,
    preferredDate: row.preferred_date,
    timeSlot: slot?.label_en ?? null,
    message: row.message,
    member,
  });
  if (mail.sent) await markRequestEmailed(row.id);
  return toPublicRequest(row);
}

export async function listMyRequests(memberId: string) {
  return (await listMemberRequests(memberId)).map(toPublicRequest);
}

// ---------------------------------------------------------------- Company Profile documents

const documentsDir = () => path.resolve(env().DOCUMENTS_DIR || path.join(process.cwd(), "..", "documents"));

export async function listDocuments(locale: Locale) {
  return (await listActiveDocuments()).map((d) => ({ key: d.key, title: locale === "ar" ? d.title_ar : d.title_en }));
}

/**
 * Saves who asked, emails the team and returns the file. The documents folder is private: this is
 * the only way to the files (brief §3).
 */
export async function downloadDocument(
  key: string,
  input: DocumentDownloadBody,
  ctx: { ip: string; locale: Locale; memberId: string | null },
) {
  limit(`web-download:${ctx.ip}`, 30, 60);
  const doc = await findActiveDocument(key);
  if (!doc) throw new AppError("DOCUMENT_NOT_FOUND", "This document isn't available.");

  const dir = documentsDir();
  const file = path.resolve(dir, doc.file_name);
  if (!file.startsWith(dir + path.sep)) throw new AppError("DOCUMENT_NOT_FOUND", "This document isn't available.");
  let content: Buffer;
  try {
    content = await readFile(file);
  } catch {
    // Logged as an error for the team: the row exists but the file is missing on the server
    throw new Error(`Document file missing: ${doc.file_name} (DOCUMENTS_DIR=${dir})`);
  }

  const requestId = await insertDocumentRequest({ documentKey: doc.key, memberId: ctx.memberId, ...input, locale: ctx.locale, ip: ctx.ip });
  const mail = await sendDownloadEmail({ documentTitle: doc.title_en, ...input });
  if (mail.sent) await markDocumentRequestEmailed(requestId);
  return { fileName: doc.file_name, content };
}
