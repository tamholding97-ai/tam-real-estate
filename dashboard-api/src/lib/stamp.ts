// Who added a dashboard record and who last changed it, for the "Added by … · Last changed by …" line on
// its page. Every record that has it returns `stamp: { createdAt, createdBy, updatedAt, updatedBy }`
// (names, or null when nobody is recorded: the website, the system, or before this was kept).
// Add `stampSql(...)` to the SELECT list and spread `presentStamp(row)` into the response.

export interface StampRow {
  stamp_created_at?: Date | null;
  stamp_created_by?: string | null;
  stamp_updated_at?: Date | null;
  stamp_updated_by?: string | null;
}

export interface Stamp {
  createdAt: string | null;
  createdBy: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

const nameOf = (idExpr: string) => `(SELECT name FROM users WHERE id = ${idExpr})`;

/**
 * A table with created_at / created_by / updated_at / updated_by (alias `a`). `created: false` when it has
 * no created_by; `createdAt: false` when it has no created_at (drop-down list choices).
 */
export const stampSql = (a: string, { created = true, createdAt = true } = {}) =>
  [
    createdAt ? `${a}.created_at AS stamp_created_at` : `NULL::timestamptz AS stamp_created_at`,
    created ? `${nameOf(`${a}.created_by`)} AS stamp_created_by` : `NULL::text AS stamp_created_by`,
    `${a}.updated_at AS stamp_updated_at`,
    `${nameOf(`${a}.updated_by`)} AS stamp_updated_by`,
  ].join(", ");

// Activity log entries that only read (exports, backup codes shown) aren't changes
const READ_ONLY_ACTIONS = `('user.export', 'member.export', 'user.backupCodes')`;

/**
 * Admins and clients: the last change is the newest activity log entry about them. `createdBy`: the
 * admin who added them (admins), none for clients (they sign up on the website).
 */
export const auditStampSql = (entityType: "user" | "member", a: string, createdByExpr: string | null) => {
  const last = `FROM audit_log al WHERE al.entity_type = '${entityType}' AND al.entity_id = ${a}.id::text AND al.action NOT IN ${READ_ONLY_ACTIONS} ORDER BY al.at DESC LIMIT 1`;
  return [
    `${a}.created_at AS stamp_created_at`,
    createdByExpr ? `${nameOf(createdByExpr)} AS stamp_created_by` : `NULL::text AS stamp_created_by`,
    `(SELECT al.at ${last}) AS stamp_updated_at`,
    `(SELECT u.name FROM users u WHERE u.id = (SELECT al.user_id ${last})) AS stamp_updated_by`,
  ].join(", ");
};

/** Requests (Inquiries): sent from the website (no creator); the last change is the newest team step in their history */
export const requestStampSql = (a: string) => {
  const last = `FROM inquiry_history h WHERE h.request_id = ${a}.id AND h.user_id IS NOT NULL ORDER BY h.at DESC LIMIT 1`;
  return [
    `${a}.created_at AS stamp_created_at`,
    `NULL::text AS stamp_created_by`,
    `(SELECT h.at ${last}) AS stamp_updated_at`,
    `(SELECT u.name FROM users u WHERE u.id = (SELECT h.user_id ${last})) AS stamp_updated_by`,
  ].join(", ");
};

export const presentStamp = (r: StampRow): { stamp: Stamp } => ({
  stamp: {
    createdAt: r.stamp_created_at?.toISOString() ?? null,
    createdBy: r.stamp_created_by ?? null,
    updatedAt: r.stamp_updated_at?.toISOString() ?? null,
    updatedBy: r.stamp_updated_by ?? null,
  },
});
