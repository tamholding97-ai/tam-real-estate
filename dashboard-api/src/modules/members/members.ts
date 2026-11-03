import type { NextRequest } from "next/server";
import { z } from "zod";
import { MEMBER_SOURCES, MEMBER_STATUSES, PAGE_SIZE_MAX } from "@/config/constants";
import { audit, diff } from "@/lib/audit";
import { CSV_MAX_ROWS, csvResponse } from "@/lib/csv";
import { isUniqueViolation, queryOne, queryRows, withTransaction, type Queryable } from "@/lib/db";
import { AppError, Errors } from "@/lib/errors";
import { ok } from "@/lib/response";
import { hasPermission, requirePermission } from "@/middleware/auth.middleware";
import { parseBody, parseQuery, route } from "@/middleware/route";
import { anyTextFilter, dateRangeFilter } from "@/utils/sql-filters";
import { email, isoDate, isUuid, optionalQuery, personName, phone, queryWithDefault, toIso } from "@/utils/validation";
import { auditStampSql, presentStamp, type StampRow } from "@/lib/stamp";
import { MEMBER_SEGMENTS, SEGMENT_SQL, segmentCounts } from "./member-segments";

// App users ("members"; the dashboard can call them something else, see the project's spec): the list
// (search, filters, sort, CSV), one member, editing their details, and their status. Members sign up
// in the app (Mobile API); nothing about them is ever deleted here: suspend (temporary block),
// deactivate (can't sign in, email and phone stay reserved), activate again. Each change goes in the
// audit log.

// ---------------------------------------------------------------- validation

const text = optionalQuery(z.string().trim().max(100));
export const MEMBER_SORTS = ["name", "status", "source", "lastActive", "lastLogin", "timeOnApp", "requests", "createdAt"] as const;
// TAM Clients' views of website accounts: all (not deleted), active, locked (8 wrong passwords), disabled
export const ACCOUNT_VIEWS = ["all", "active", "locked", "disabled"] as const;

const listQuery = z.object({
  page: queryWithDefault(z.coerce.number().int().min(1), 1),
  pageSize: queryWithDefault(z.coerce.number().int().min(1).max(PAGE_SIZE_MAX), 20),
  // Name, email or phone in one box
  search: text,
  status: optionalQuery(z.enum(MEMBER_STATUSES)),
  // Instead of status: the Clients page's views
  account: optionalQuery(z.enum(ACCOUNT_VIEWS)),
  source: optionalQuery(z.enum(MEMBER_SOURCES)),
  // A group to act on (member-segments)
  segment: optionalQuery(z.enum(MEMBER_SEGMENTS)),
  // Joined between (both days included)
  dateFrom: optionalQuery(isoDate),
  dateTo: optionalQuery(isoDate),
  sortBy: queryWithDefault(z.enum(MEMBER_SORTS), "createdAt"),
  sortDir: queryWithDefault(z.enum(["asc", "desc"]), "desc"),
  // csv: the whole filtered list as a download (up to CSV_MAX_ROWS)
  format: optionalQuery(z.enum(["json", "csv"])),
});

const blankToNull = (v: unknown) => (v === "" || v === undefined ? null : v);
// Members who signed up with a mobile number may have no email: at least one of the two
const updateBody = z.object({
  name: personName,
  email: z.preprocess(blankToNull, email.nullable()),
  phone: z.preprocess(blankToNull, phone.nullable()),
});
const statusBody = z.object({ status: z.enum(["active", "suspended", "deactivated"]) });

// ---------------------------------------------------------------- reading

interface MemberRow extends StampRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: (typeof MEMBER_STATUSES)[number];
  source: (typeof MEMBER_SOURCES)[number];
  must_change_password: boolean;
  two_factor_enabled: boolean;
  google: boolean;
  apple: boolean;
  email_verified_at: Date | null;
  phone_verified_at: Date | null;
  last_login_at: Date | null;
  last_active_at: Date | null;
  app_time_seconds: string;
  status_changed_at: Date | null;
  status_changed_by: string | null;
  status_changed_by_name: string | null;
  closed_by_member_at: Date | null;
  close_reason: string | null;
  contact_consent_at: Date | null;
  locked: boolean;
  locked_until: Date | null;
  failed_logins: number;
  requests: number;
  locale: "en" | "ar";
  created_at: Date;
}

const SELECT = `
  SELECT m.id, m.name, m.email, m.phone, m.status, m.source, m.must_change_password, m.two_factor_enabled,
         m.google_sub IS NOT NULL AS google, m.apple_sub IS NOT NULL AS apple, m.email_verified_at, m.phone_verified_at,
         m.last_login_at, m.last_active_at, m.app_time_seconds::text, m.status_changed_at, m.status_changed_by,
         u.name AS status_changed_by_name, m.closed_by_member_at, m.close_reason,
         m.contact_consent_at, COALESCE(m.locked_until > now(), false) AS locked, m.locked_until, m.failed_logins,
         (SELECT count(*)::int FROM property_requests pr WHERE pr.member_id = m.id) AS requests, m.locale, m.created_at,
         ${auditStampSql("member", "m", null)}
  FROM members m LEFT JOIN users u ON u.id = m.status_changed_by`;

const present = (r: MemberRow) => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  /** active · suspended (temporary block) · deactivated (by an admin) · deleted (by the member, in the app) */
  status: r.status,
  /** website (signed up on tam.com.qa) · mobile_app (signed up in the app) · admin (added from the dashboard) */
  source: r.source,
  mustChangePassword: r.must_change_password,
  twoFactorEnabled: r.two_factor_enabled,
  /** How they can sign in besides the password / code */
  linked: { google: r.google, apple: r.apple },
  emailVerifiedAt: toIso(r.email_verified_at),
  phoneVerifiedAt: toIso(r.phone_verified_at),
  lastLoginAt: toIso(r.last_login_at),
  /** The last signed-in request from the app */
  lastActiveAt: toIso(r.last_active_at),
  timeOnAppSeconds: Number(r.app_time_seconds),
  statusChangedAt: toIso(r.status_changed_at),
  statusChangedBy: r.status_changed_by ? { id: r.status_changed_by, name: r.status_changed_by_name ?? "" } : null,
  /** The member deleted their account in the app (and why, if they said) */
  closedByMember: r.status === "deleted" && Boolean(r.closed_by_member_at),
  closeReason: r.close_reason,
  ...presentStamp(r),
  /** Website: agreed to be contacted at sign-up */
  contactConsentAt: toIso(r.contact_consent_at),
  /** Website: sign-in locked after 8 wrong passwords (until lockedUntil, or "Unlock") */
  locked: r.locked,
  lockedUntil: r.locked ? toIso(r.locked_until) : null,
  failedLogins: r.failed_logins,
  /** Viewing requests and enquiries sent from the website */
  requests: r.requests,
  /** The website's language they signed up in */
  locale: r.locale,
  createdAt: r.created_at.toISOString(),
});

const SORT_SQL: Record<(typeof MEMBER_SORTS)[number], string> = {
  name: "lower(m.name)",
  status: "m.status",
  source: "m.source",
  lastActive: "m.last_active_at",
  lastLogin: "m.last_login_at",
  requests: "requests",
  timeOnApp: "m.app_time_seconds",
  createdAt: "m.created_at",
};

/** The Clients page's views (`managers`: may see deactivated accounts) */
const ACCOUNT_SQL = (view: (typeof ACCOUNT_VIEWS)[number], managers: boolean) =>
  ({
    all: managers ? "m.status <> 'deleted'" : "m.status NOT IN ('deactivated', 'deleted')",
    active: "m.status = 'active' AND NOT COALESCE(m.locked_until > now(), false)",
    locked: "m.status = 'active' AND m.locked_until > now()",
    disabled: managers ? "m.status IN ('suspended', 'deactivated')" : "m.status = 'suspended'",
  })[view];

function listWhere(q: z.infer<typeof listQuery>, managers = false) {
  const f = { where: [] as string[], values: [] as unknown[] };
  anyTextFilter(f, { name: "m.name", email: "m.email", phone: "m.phone" }, q.search);
  if (q.account) {
    f.where.push(`(${ACCOUNT_SQL(q.account, managers)})`);
  } else if (q.status) {
    f.values.push(q.status);
    f.where.push(`m.status = $${f.values.length}`);
  } else {
    // Deactivated and deleted members only show when asked for
    f.where.push(`m.status NOT IN ('deactivated', 'deleted')`);
  }
  if (q.source) {
    f.values.push(q.source);
    f.where.push(`m.source = $${f.values.length}`);
  }
  if (q.segment) f.where.push(`(${SEGMENT_SQL[q.segment]})`);
  dateRangeFilter(f, "m.created_at", q.dateFrom, q.dateTo);
  return { sql: f.where.length ? `WHERE ${f.where.join(" AND ")}` : "", values: f.values };
}

async function findMember(id: string, q?: Queryable) {
  return isUuid(id) ? queryOne<MemberRow>(`${SELECT} WHERE m.id = $1`, [id], q) : null;
}

const notFound = () => new AppError("MEMBER_NOT_FOUND", "Member not found");

export async function getMember(id: string) {
  const row = await findMember(id);
  if (!row) throw notFound();
  return present(row);
}

// ---------------------------------------------------------------- routes

// GET /api/v1/members?page&pageSize&search&status&source&segment&dateFrom&dateTo&sortBy&sortDir&format=csv
// Deactivated and deleted members only with status=… and members.manage.
export const list = route(
  async ({ req, user }) => {
    const q = parseQuery(req, listQuery);
    if ((q.status === "deactivated" || q.status === "deleted") && !hasPermission(user, "members.manage")) throw Errors.permissionDenied();
    const { sql, values } = listWhere(q, hasPermission(user, "members.manage"));
    const order = `${SORT_SQL[q.sortBy]} ${q.sortDir === "asc" ? "ASC" : "DESC"} NULLS LAST, m.id`;
    if (q.format === "csv") {
      // Every CSV download needs the Export permission
      requirePermission(user, "data.export");
      const rows = await queryRows<MemberRow>(`${SELECT} ${sql} ORDER BY ${order} LIMIT ${CSV_MAX_ROWS}`, values);
      await audit(req, user.id, { action: "member.export", entityType: "member", summary: `${rows.length} rows` });
      return csvResponse(`members-${new Date().toISOString().slice(0, 10)}`, ["Name", "Email", "Phone", "Status", "Source", "Joined", "Last sign-in", "Requests", "Agreed to be contacted"], rows.map((r) => [
        r.name,
        r.email,
        r.phone,
        r.status,
        r.source,
        r.created_at,
        r.last_login_at,
        r.requests,
        r.contact_consent_at,
      ]));
    }
    const [rows, total] = await Promise.all([
      queryRows<MemberRow>(`${SELECT} ${sql} ORDER BY ${order} LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}`, values),
      queryOne<{ n: number }>(`SELECT count(*)::int AS n FROM members m ${sql}`, values),
    ]);
    return ok({ items: rows.map(present), total: total?.n ?? 0, page: q.page, pageSize: q.pageSize });
  },
  { permission: "members.view" },
);

// GET /api/v1/members/segments -> { inactive, new }: how many members are in each group now
export const segments = route(async () => ok(await segmentCounts()), { permission: "members.view" });

// GET /api/v1/members/:id
export const get = route<{ id: string }>(async ({ params }) => ok(await getMember(params.id)), { permission: "members.view" });

const conflict = (error: unknown) => {
  const index = isUniqueViolation(error) ? (error as { constraint?: string }).constraint : undefined;
  if (index === "members_email_unique") return new AppError("MEMBER_EMAIL_EXISTS", "Another member has this email");
  if (index === "members_phone_unique") return new AppError("MEMBER_PHONE_EXISTS", "Another member has this mobile number");
  return error;
};

// PUT /api/v1/members/:id  { name, email, phone }
export const update = route<{ id: string }>(
  async ({ req, params, user }) => {
    const body = await parseBody(req, updateBody, { email: "INVALID_EMAIL" });
    if (!body.email && !body.phone) throw new AppError("EMAIL_OR_PHONE_REQUIRED", "Enter an email or a mobile number");
    const before = await findMember(params.id);
    if (!before) throw notFound();
    if (before.status === "deleted") throw new AppError("MEMBER_DELETED", "This member deleted their account");
    await queryOne(`UPDATE members SET name = $2, email = $3, phone = $4 WHERE id = $1`, [params.id, body.name, body.email, body.phone]).catch((e) => {
      throw conflict(e);
    });
    await audit(req, user.id, { action: "member.update", entityType: "member", entityId: params.id, summary: body.name, changes: diff(before, body, ["name", "email", "phone"]) });
    return ok(await getMember(params.id));
  },
  { permission: "members.manage" },
);

// PATCH /api/v1/members/:id  { status: active | suspended | deactivated }
// Suspended and deactivated members are signed out of the app at their next request.
export const changeStatus = route<{ id: string }>(
  async ({ req, params, user }) => {
    const { status } = await parseBody(req, statusBody);
    await setStatus(req, params.id, status, user.id);
    return ok(await getMember(params.id));
  },
  { permission: "members.manage" },
);

async function setStatus(req: NextRequest, id: string, status: "active" | "suspended" | "deactivated", adminId: string) {
  await withTransaction(async (tx) => {
    const member = isUuid(id) ? await queryOne<{ status: string; name: string; email: string | null; phone: string | null }>(`SELECT status, name, email, phone FROM members WHERE id = $1 FOR UPDATE`, [id], tx) : null;
    if (!member) throw notFound();
    if (member.status === status) return;
    if (member.status === "deleted") throw new AppError("MEMBER_DELETED", "This member deleted their account; they can sign up again");
    await tx
      .query(`UPDATE members SET status = $2, status_changed_at = now(), status_changed_by = $3 WHERE id = $1`, [id, status, adminId])
      .catch((e) => {
        throw conflict(e);
      });
    // Blocked: their sign-ins end now (the app asks them to sign in, and is told why)
    if (status !== "active") {
      await tx.query(`UPDATE member_sessions SET revoked_at = now(), revoked_reason = 'account_blocked' WHERE member_id = $1 AND revoked_at IS NULL`, [id]);
    }
    await audit(req, adminId, { action: `member.${status === "active" ? "activate" : status === "suspended" ? "suspend" : "deactivate"}`, entityType: "member", entityId: id, summary: member.name, changes: { status: [member.status, status] } }, tx);
  });
}

// POST /api/v1/members/:id/two-factor/disable -> the member
// Turns off the member's two-step verification (lost phone and backup codes, after checking who they are).
export const disableTwoFactor = route<{ id: string }>(
  async ({ req, params, user }) => {
    const row = isUuid(params.id)
      ? await queryOne<{ name: string }>(
          `UPDATE members SET two_factor_enabled = false, two_factor_secret = NULL, two_factor_last_step = NULL, two_factor_failed_attempts = 0,
                  two_factor_locked_until = NULL, two_factor_changed_at = now(), two_factor_changed_by = $2
           WHERE id = $1 AND two_factor_enabled RETURNING name`,
          [params.id, user.id],
        )
      : null;
    if (!row) {
      await getMember(params.id); // MEMBER_NOT_FOUND first
      throw new AppError("TWO_FACTOR_NOT_ENABLED", "Two-step verification is already off for this member");
    }
    await queryOne(`UPDATE member_two_factor_backup_codes SET revoked_at = now() WHERE member_id = $1 AND used_at IS NULL AND revoked_at IS NULL`, [params.id]);
    await audit(req, user.id, { action: "member.twoFactorOff", entityType: "member", entityId: params.id, summary: row.name });
    return ok(await getMember(params.id));
  },
  { permission: "members.manage" },
);

// GET /api/v1/members/website-summary
//   -> { total, newThisMonth, activeLast30Days, lockedOrDisabled, counts: { all, active, locked, disabled } }
// The Clients page's stat line and tab counts (every account that isn't deleted)
export const websiteSummary = route(
  async ({ user }) => {
    const managers = hasPermission(user, "members.manage");
    const row = await queryOne<Record<string, number>>(
      `SELECT ${ACCOUNT_VIEWS.map((v) => `count(*) FILTER (WHERE ${ACCOUNT_SQL(v, managers)})::int AS ${v}`).join(", ")},
              count(*) FILTER (WHERE m.created_at >= date_trunc('month', now()))::int AS new_month,
              count(*) FILTER (WHERE m.last_login_at > now() - interval '30 days')::int AS active_30
       FROM members m WHERE m.status <> 'deleted'`,
    );
    const r = row!;
    return ok({
      total: r.all,
      newThisMonth: r.new_month,
      activeLast30Days: r.active_30,
      lockedOrDisabled: r.locked + r.disabled,
      counts: { all: r.all, active: r.active, locked: r.locked, disabled: r.disabled },
    });
  },
  { permission: "members.view" },
);

// DELETE /api/v1/members/:id -> { deleted: true }
// Closes the account for good: signed out everywhere, its email and mobile free to sign up again. Its
// requests stay in Inquiries with the name.
export const remove = route<{ id: string }>(
  async ({ req, params, user }) => {
    await withTransaction(async (tx) => {
      const member = isUuid(params.id) ? await queryOne<{ name: string; status: string }>(`SELECT name, status FROM members WHERE id = $1 FOR UPDATE`, [params.id], tx) : null;
      if (!member || member.status === "deleted") throw notFound();
      await tx.query(`UPDATE members SET status = 'deleted', status_changed_at = now(), status_changed_by = $2, failed_logins = 0, locked_until = NULL WHERE id = $1`, [params.id, user.id]);
      await tx.query(`UPDATE member_sessions SET revoked_at = now(), revoked_reason = 'account_closed' WHERE member_id = $1 AND revoked_at IS NULL`, [params.id]);
      await audit(req, user.id, { action: "member.delete", entityType: "member", entityId: params.id, summary: member.name, changes: { status: [member.status, "deleted"] } }, tx);
    });
    return ok({ deleted: true });
  },
  { permission: "members.delete" },
);
