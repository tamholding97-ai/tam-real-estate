import { z } from "zod";
import { PAGE_SIZE_MAX, type Locale } from "@/config/constants";
import { CSV_MAX_ROWS, csvResponse } from "@/lib/csv";
import { queryOne, queryRows } from "@/lib/db";
import { ok } from "@/lib/response";
import { requirePermission } from "@/middleware/auth.middleware";
import { parseQuery, route } from "@/middleware/route";
import { dateRangeFilter } from "@/utils/sql-filters";
import { isoDate, isUuid, likePattern, optionalQuery, queryWithDefault } from "@/utils/validation";

// The activity log (the prototype's Activity log): who changed what in the dashboard, newest first, in the
// prototype's areas. Entries are written by lib/audit and never edited or deleted.

// The prototype's areas (pages/activity-log.js), from the action's first part. An admin's change to their
// own account (two-step verification, backup codes) is "account".
export const AREAS = ["inquiries", "chat", "clients", "properties", "downloads", "content", "media", "settings", "team", "account"] as const;
const AREA_OF: Record<string, (typeof AREAS)[number]> = {
  inquiry: "inquiries",
  chat: "chat",
  member: "clients",
  notification: "clients",
  listing: "properties",
  unit: "properties",
  project: "properties",
  document: "downloads",
  article: "content",
  site: "content",
  help: "content",
  support: "content",
  legal: "content",
  media: "media",
  file: "media",
  settings: "settings",
  maintenance: "settings",
  list: "settings",
  job: "settings",
  notificationType: "settings",
  user: "team",
  role: "team",
  permissions: "team",
};
const AREA_SQL = `CASE WHEN a.action LIKE 'user.%' AND a.entity_id = a.user_id::text THEN 'account'
  ${Object.entries(AREA_OF)
    .map(([prefix, area]) => `WHEN split_part(a.action, '.', 1) = '${prefix}' THEN '${area}'`)
    .join("\n  ")}
  ELSE 'settings' END`;

const listQuery = z.object({
  // The summary, the action or the admin's name / email
  search: optionalQuery(z.string().trim().max(100)),
  // An exact action ("member.suspend") or an area ("member.")
  action: optionalQuery(z.string().trim().max(60)),
  userId: optionalQuery(z.string().uuid()),
  area: optionalQuery(z.enum(AREAS)),
  entityType: optionalQuery(z.string().trim().max(40)),
  entityId: optionalQuery(z.string().trim().max(100)),
  dateFrom: optionalQuery(isoDate),
  dateTo: optionalQuery(isoDate),
  page: queryWithDefault(z.coerce.number().int().min(1), 1),
  pageSize: queryWithDefault(z.coerce.number().int().min(1).max(PAGE_SIZE_MAX), 25),
  format: optionalQuery(z.enum(["json", "csv"])),
});

interface Row {
  id: string;
  at: Date;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string | null;
  changes: Record<string, [unknown, unknown]> | null;
  ip: string | null;
  user_agent: string | null;
  user_id: string | null;
  user_name: string | null;
  user_email: string | null;
  user_name_ar: string | null;
  user_removed: boolean | null;
  role_name_en: string | null;
  role_name_ar: string | null;
  area: (typeof AREAS)[number];
}

const SELECT = `
  SELECT a.id::text, a.at, a.action, a.entity_type, a.entity_id, a.summary, a.changes, a.ip, a.user_agent, a.user_id,
         u.name AS user_name, COALESCE(u.removed_email, u.email) AS user_email, u.name_ar AS user_name_ar, u.status = 'removed' AS user_removed,
         r.name_en AS role_name_en, r.name_ar AS role_name_ar, ${AREA_SQL} AS area
  FROM audit_log a LEFT JOIN users u ON u.id = a.user_id LEFT JOIN roles r ON r.id = u.role_id`;

const present = (r: Row, locale: Locale) => ({
  id: r.id,
  at: r.at.toISOString(),
  action: r.action,
  entityType: r.entity_type,
  entityId: r.entity_id,
  summary: r.summary,
  /** { field: [before, after] } */
  changes: r.changes,
  area: r.area,
  by: r.user_id
    ? {
        id: r.user_id,
        name: (locale === "ar" && r.user_name_ar) || r.user_name || "",
        email: r.user_email ?? "",
        role: (locale === "ar" ? r.role_name_ar || r.role_name_en : r.role_name_en) ?? null,
        /** Taken off the team since */
        removed: Boolean(r.user_removed),
      }
    : null,
  ip: r.ip,
  userAgent: r.user_agent,
});

// GET /api/v1/audit-log?search&action&userId&entityType&entityId&dateFrom&dateTo&page&pageSize&format=csv
export const listRoute = route(
  async ({ req, user, locale }) => {
    const q = parseQuery(req, listQuery);
    const f = { where: [] as string[], values: [] as unknown[] };
    if (q.search) {
      f.values.push(likePattern(q.search));
      const i = f.values.length;
      f.where.push(`(a.summary ILIKE $${i} OR a.action ILIKE $${i} OR u.name ILIKE $${i} OR u.name_ar ILIKE $${i} OR u.email ILIKE $${i})`);
    }
    if (q.action) {
      f.values.push(q.action.endsWith(".") ? `${q.action}%` : q.action);
      f.where.push(q.action.endsWith(".") ? `a.action LIKE $${f.values.length}` : `a.action = $${f.values.length}`);
    }
    if (q.userId && isUuid(q.userId)) {
      f.values.push(q.userId);
      f.where.push(`a.user_id = $${f.values.length}`);
    }
    if (q.entityType) {
      f.values.push(q.entityType);
      f.where.push(`a.entity_type = $${f.values.length}`);
    }
    if (q.entityId) {
      f.values.push(q.entityId);
      f.where.push(`a.entity_id = $${f.values.length}`);
    }
    if (q.area) {
      f.values.push(q.area);
      f.where.push(`(${AREA_SQL}) = $${f.values.length}`);
    }
    dateRangeFilter(f, "a.at", q.dateFrom, q.dateTo);
    const where = f.where.length ? `WHERE ${f.where.join(" AND ")}` : "";
    if (q.format === "csv") {
      // Every CSV download needs the Export permission
      requirePermission(user, "data.export");
      const rows = await queryRows<Row>(`${SELECT} ${where} ORDER BY a.at DESC, a.id DESC LIMIT ${CSV_MAX_ROWS}`, f.values);
      return csvResponse(`audit-log-${new Date().toISOString().slice(0, 10)}`, ["When", "Admin", "Email", "Role", "Area", "Action", "About", "Summary", "Changes", "IP"], rows.map((r) => [
        r.at,
        r.user_name,
        r.user_email,
        r.role_name_en,
        r.area,
        r.action,
        [r.entity_type, r.entity_id].filter(Boolean).join(" "),
        r.summary,
        r.changes ? JSON.stringify(r.changes) : "",
        r.ip,
      ]));
    }
    const [rows, total] = await Promise.all([
      queryRows<Row>(`${SELECT} ${where} ORDER BY a.at DESC, a.id DESC LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}`, f.values),
      queryOne<{ n: number }>(`SELECT count(*)::int AS n FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ${where}`, f.values),
    ]);
    return ok({ items: rows.map((r) => present(r, locale)), total: total?.n ?? 0, page: q.page, pageSize: q.pageSize });
  },
  { permission: "auditLog.view" },
);

// GET /api/v1/audit-log/actions -> { items: ["member.suspend", …] }   the actions recorded so far (for the filter)
export const actionsRoute = route(
  async () => ok({ items: (await queryRows<{ action: string }>(`SELECT DISTINCT action FROM audit_log ORDER BY action`)).map((r) => r.action) }),
  { permission: "auditLog.view" },
);

// GET /api/v1/audit-log/people -> { items: [{ id, name }] }   everyone in the log, removed admins too (for the filter)
export const peopleRoute = route(
  async ({ locale }) =>
    ok({
      items: (
        await queryRows<{ id: string; name: string; name_ar: string }>(
          `SELECT u.id, u.name, u.name_ar FROM users u WHERE EXISTS (SELECT 1 FROM audit_log a WHERE a.user_id = u.id) ORDER BY lower(u.name)`,
        )
      ).map((u) => ({ id: u.id, name: (locale === "ar" && u.name_ar) || u.name })),
    }),
  { permission: "auditLog.view" },
);
