import { db, queryOne, queryRows, type Queryable } from "@/lib/db";
import { SUPER_ADMIN_ROLE } from "@/config/constants";
import { likePattern } from "@/utils/validation";
import { auditStampSql } from "@/lib/stamp";
import type { UserProfile, UserRow, UserStatus } from "./users.types";

export const USER_SELECT = `
  SELECT u.id, u.name, u.email, u.status, u.role_id, u.created_at, u.last_login_at, u.two_factor_enabled,
         u.name_ar, u.title_en, u.title_ar, u.phone, cb.name AS created_by_name,
         ${auditStampSql("user", "u", "u.created_by")},
         (SELECT count(*)::int FROM property_requests pr WHERE pr.assigned_to = u.id AND pr.stage <> 'closed') AS open_requests,
         r.key AS role_key, r.name_en AS role_name_en, r.name_ar AS role_name_ar,
         r.description_en AS role_description_en, r.description_ar AS role_description_ar, r.status AS role_status
  FROM users u
  LEFT JOIN roles r ON r.id = u.role_id
  LEFT JOIN users cb ON cb.id = u.created_by`;
// Removed admins are left out of every list and lookup here
const NOT_REMOVED = `u.status <> 'removed'`;

interface ListFilters {
  page: number;
  pageSize: number;
  search?: string;
  roleId?: string;
  status?: UserStatus;
}

export async function listUsers({ page, pageSize, search, roleId, status }: ListFilters) {
  const where: string[] = [NOT_REMOVED];
  const values: unknown[] = [];
  if (search) {
    values.push(likePattern(search));
    where.push(`(u.name ILIKE $${values.length} OR u.name_ar ILIKE $${values.length} OR u.email ILIKE $${values.length})`);
  }
  if (roleId) {
    values.push(roleId);
    where.push(`u.role_id = $${values.length}`);
  }
  if (status) {
    values.push(status);
    where.push(`u.status = $${values.length}`);
  }
  const whereSql = `WHERE ${where.join(" AND ")}`;

  const total = await queryOne<{ count: number }>(`SELECT count(*)::int AS count FROM users u ${whereSql}`, values);
  values.push(pageSize, (page - 1) * pageSize);
  const rows = await queryRows<UserRow>(
    `${USER_SELECT} ${whereSql}
     -- As in the prototype: suspended last, super admins first, then by name
     ORDER BY (u.status = 'suspended'), (r.key = '${SUPER_ADMIN_ROLE}') DESC, lower(u.name), u.id
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values,
  );
  return { rows, total: total?.count ?? 0 };
}

export function findUserById(id: string, q: Queryable = db) {
  return queryOne<UserRow>(`${USER_SELECT} WHERE u.id = $1 AND ${NOT_REMOVED}`, [id], q);
}

export async function insertInvitedUser(input: { name: string; email: string; roleId: string }) {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO users (name, email, role_id, status) VALUES ($1, $2, $3, 'invited') RETURNING id`,
    [input.name, input.email, input.roleId],
  );
  return row!.id;
}

/** An admin added with a password: active right away. */
export async function insertActiveUser(input: { name: string; email: string; roleId: string; passwordHash: string }) {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO users (name, email, role_id, status, password_hash, password_changed_at)
     VALUES ($1, lower($2), $3, 'active', $4, now()) RETURNING id`,
    [input.name, input.email, input.roleId, input.passwordHash],
  );
  return row!.id;
}

/**
 * A new password set by the super admin: the admin's earlier sign-ins end (password_changed_at),
 * and an invited admin becomes active.
 */
export async function setUserPassword(id: string, passwordHash: string, q: Queryable = db) {
  await q.query(
    `UPDATE users SET password_hash = $2, password_changed_at = now(),
                      status = CASE WHEN status = 'invited' THEN 'active' ELSE status END
     WHERE id = $1`,
    [id, passwordHash],
  );
}

export async function updateUser(
  id: string,
  changes: { status?: UserStatus; roleId?: string; name?: string; email?: string } & UserProfile,
  q: Queryable = db,
) {
  await q.query(
    `UPDATE users SET status = COALESCE($2, status), role_id = COALESCE($3, role_id), name = COALESCE($4, name),
                      email = COALESCE(lower($5), email), name_ar = COALESCE($6, name_ar), title_en = COALESCE($7, title_en),
                      title_ar = COALESCE($8, title_ar), phone = COALESCE($9, phone)
     WHERE id = $1`,
    [
      id,
      changes.status ?? null,
      changes.roleId ?? null,
      changes.name ?? null,
      changes.email ?? null,
      changes.nameAr ?? null,
      changes.titleEn ?? null,
      changes.titleAr ?? null,
      changes.phone ?? null,
    ],
  );
}

/** A new admin's profile (Arabic name, job title, phone) and who added them */
export async function setProfile(id: string, profile: UserProfile, createdBy: string | null, q: Queryable = db) {
  await q.query(
    `UPDATE users SET name_ar = $2, title_en = $3, title_ar = $4, phone = $5, created_by = $6 WHERE id = $1`,
    [id, profile.nameAr ?? "", profile.titleEn ?? "", profile.titleAr ?? "", profile.phone ?? "", createdBy],
  );
}

/**
 * Takes an admin off the team: hidden from the lists, can't sign in (their address is replaced, kept in
 * removed_email, so it can be used for a new account), and their open requests are unassigned.
 */
export async function markRemoved(id: string, actorId: string, q: Queryable) {
  await q.query(
    `UPDATE users SET status = 'removed', removed_at = now(), removed_email = email, email = 'removed+' || id || '@invalid.local',
                      two_factor_enabled = false, two_factor_secret = NULL
     WHERE id = $1`,
    [id],
  );
  const open = await queryRows<{ id: string }>(
    `UPDATE property_requests SET assigned_to = NULL WHERE assigned_to = $1 AND stage <> 'closed' RETURNING id`,
    [id],
    q,
  );
  for (const r of open) {
    await q.query(`INSERT INTO inquiry_history (request_id, user_id, type) VALUES ($1, $2, 'unassigned')`, [r.id, actorId]);
  }
  return open.length;
}

/** Active super admins other than `exceptUserId`, locked so two requests can't both remove the last one. */
export async function countOtherActiveSuperAdmins(exceptUserId: string, q: Queryable) {
  const rows = await queryRows<{ id: string }>(
    `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
     WHERE r.key = $1 AND u.status = 'active' AND u.id <> $2
     FOR UPDATE OF u`,
    [SUPER_ADMIN_ROLE, exceptUserId],
    q,
  );
  return rows.length;
}
