import type { Locale } from "@/config/constants";
import { db, queryOne, queryRows, type Queryable } from "@/lib/db";

// SQL for website accounts, their requests and the Company Profile downloads.

/** A member who signed up on tam.com.qa: active right away, consent recorded. */
export async function insertWebsiteMember(
  input: { name: string; email: string; phone: string; passwordHash: string; locale: Locale },
  q: Queryable = db,
) {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO members (name, email, phone, status, source, password_hash, password_changed_at, contact_consent_at, locale)
     VALUES ($1, lower($2), $3, 'active', 'website', $4, now(), now(), $5)
     RETURNING id`,
    [input.name, input.email, input.phone, input.passwordHash, input.locale],
    q,
  );
  return row!.id;
}

/** The lock state; `locked` is computed by the database clock. */
export function findLock(memberId: string, q: Queryable = db) {
  return queryOne<{ locked: boolean; seconds_left: number }>(
    `SELECT COALESCE(locked_until > now(), false) AS locked,
            GREATEST(0, CEIL(EXTRACT(EPOCH FROM (locked_until - now()))))::int AS seconds_left
     FROM members WHERE id = $1`,
    [memberId],
    q,
  );
}

/**
 * One more wrong password. The `after`-th in a row locks sign-in for `minutes` (and the count starts
 * again). Returns whether the account is now locked.
 */
export async function registerFailedLogin(memberId: string, after: number, minutes: number, q: Queryable = db) {
  const row = await queryOne<{ locked: boolean }>(
    `UPDATE members
     SET failed_logins = CASE WHEN failed_logins + 1 >= $2 THEN 0 ELSE failed_logins + 1 END,
         locked_until  = CASE WHEN failed_logins + 1 >= $2 THEN now() + make_interval(mins => $3) ELSE locked_until END
     WHERE id = $1
     RETURNING COALESCE(locked_until > now(), false) AS locked`,
    [memberId, after, minutes],
    q,
  );
  return Boolean(row?.locked);
}

export async function clearFailedLogins(memberId: string, q: Queryable = db) {
  await q.query(`UPDATE members SET failed_logins = 0, locked_until = NULL WHERE id = $1 AND (failed_logins > 0 OR locked_until IS NOT NULL)`, [
    memberId,
  ]);
}

/** A live website session (cookie): not revoked, not expired. */
export function findLiveSession(tokenHash: string) {
  return queryOne<{ member_id: string; family_id: string }>(
    `SELECT member_id, family_id FROM member_sessions
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()`,
    [tokenHash],
  );
}

export function findWebsiteProfile(memberId: string) {
  return queryOne<{ id: string; name: string; email: string | null; phone: string | null; created_at: Date }>(
    `SELECT id, name, email, phone, created_at FROM members WHERE id = $1`,
    [memberId],
  );
}

// ---------------------------------------------------------------- viewing requests and enquiries

export interface PropertyRequestRow {
  id: string;
  ref_no: string;
  kind: "viewing" | "enquiry";
  property_slug: string;
  property_name: string;
  preferred_date: string | null;
  time_slot: "morning" | "afternoon" | "evening" | null;
  message: string | null;
  stage: string;
  created_at: Date;
}

const REQUEST_COLUMNS = `id, ref_no, kind, property_slug, property_name, to_char(preferred_date, 'YYYY-MM-DD') AS preferred_date,
  time_slot, message, stage, created_at`;

export function insertPropertyRequest(
  input: {
    memberId: string;
    kind: "viewing" | "enquiry";
    listingId: string;
    propertySlug: string;
    propertyName: string;
    preferredDate: string | null;
    timeSlot: string | null;
    message: string | null;
    locale: Locale;
    ip: string;
  },
  q: Queryable = db,
) {
  return queryOne<PropertyRequestRow>(
    `INSERT INTO property_requests (member_id, kind, property_slug, property_name, preferred_date, time_slot, message, locale, ip, listing_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING ${REQUEST_COLUMNS}`,
    [
      input.memberId,
      input.kind,
      input.propertySlug,
      input.propertyName,
      input.preferredDate,
      input.timeSlot,
      input.message,
      input.locale,
      ipOrNull(input.ip),
      input.listingId,
    ],
    q,
  );
}

export function listMemberRequests(memberId: string, limit = 100) {
  return queryRows<PropertyRequestRow>(
    `SELECT ${REQUEST_COLUMNS} FROM property_requests WHERE member_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [memberId, limit],
  );
}

export async function markRequestEmailed(id: string) {
  await db.query(`UPDATE property_requests SET email_sent = true WHERE id = $1`, [id]);
}

// ---------------------------------------------------------------- documents

export interface WebsiteDocumentRow {
  key: string;
  title_en: string;
  title_ar: string;
  file_name: string;
}

export function listActiveDocuments() {
  return queryRows<WebsiteDocumentRow>(`SELECT key, title_en, title_ar, file_name FROM website_documents WHERE is_active ORDER BY sort_order, key`);
}

export function findActiveDocument(key: string) {
  return queryOne<WebsiteDocumentRow>(`SELECT key, title_en, title_ar, file_name FROM website_documents WHERE key = $1 AND is_active`, [key]);
}

export async function insertDocumentRequest(input: {
  documentKey: string;
  memberId: string | null;
  name: string;
  email: string;
  phone: string;
  locale: Locale;
  ip: string;
}) {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO document_requests (document_key, member_id, name, email, phone, locale, ip)
     VALUES ($1, $2, $3, lower($4), $5, $6, $7) RETURNING id`,
    [input.documentKey, input.memberId, input.name, input.email, input.phone, input.locale, ipOrNull(input.ip)],
  );
  return row!.id;
}

export async function markDocumentRequestEmailed(id: string) {
  await db.query(`UPDATE document_requests SET email_sent = true WHERE id = $1`, [id]);
}

/** "local" (no proxy in development) or anything that isn't an address is stored as NULL. */
function ipOrNull(ip: string) {
  return /^[0-9a-fA-F:.]+$/.test(ip) && ip.length <= 45 ? ip : null;
}
