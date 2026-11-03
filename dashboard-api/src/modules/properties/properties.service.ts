import type { Locale } from "@/config/constants";
import { db, isUniqueViolation, queryOne, queryRows } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { websiteAsset } from "@/lib/website";
import { textFilter } from "@/utils/sql-filters";
import { isUuid } from "@/utils/validation";
import { presentStamp, stampSql, type StampRow } from "@/lib/stamp";
import type { UnitBody, UnitsQuery, UpdateProjectBody, UpdateUnitBody } from "./properties.validation";

// Properties: the projects TAM leases, sells and manages (occupancy from their unit counts per kind)
// and the units in them. Leased, managed and sold will follow the client linked to a unit once
// Clients is built; until then staff set the status. Deleting a unit only marks it deleted (kept).

const pick = (en: string, ar: string, locale: Locale) => (locale === "ar" ? ar || en : en);

interface ProjectRow {
  id: string;
  code: string;
  name_en: string;
  name_ar: string;
  location_en: string;
  location_ar: string;
  kind: string;
  image: string;
  mix: { kind: string; total: number; occupied: number }[];
  units: Record<string, number> | null;
  updated_at: Date;
}
type ProjectStampRow = ProjectRow & StampRow;

const presentProject = (r: ProjectStampRow, locale: Locale) => {
  const total = r.mix.reduce((n, m) => n + m.total, 0);
  const occupied = r.mix.reduce((n, m) => n + m.occupied, 0);
  return {
    id: r.id,
    code: r.code,
    name: pick(r.name_en, r.name_ar, locale),
    nameEn: r.name_en,
    nameAr: r.name_ar,
    location: pick(r.location_en, r.location_ar, locale),
    locationEn: r.location_en,
    locationAr: r.location_ar,
    kind: r.kind,
    image: r.image ? websiteAsset(r.image) : null,
    mix: r.mix,
    total,
    occupied,
    /** 0-100, null without units */
    occupancy: total ? Math.round((occupied / total) * 1000) / 10 : null,
    /** Units in the unit list per status */
    unitsByStatus: r.units ?? {},
    updatedAt: r.updated_at.toISOString(),
    ...presentStamp(r),
  };
};

const PROJECT_SELECT = `
  SELECT p.id, p.code, p.name_en, p.name_ar, p.location_en, p.location_ar, p.kind, p.image, p.mix, p.updated_at, ${stampSql("p")},
         (SELECT jsonb_object_agg(s.status, s.n) FROM (SELECT status, count(*)::int AS n FROM units u
            WHERE u.project_id = p.id AND u.deleted_at IS NULL GROUP BY status) s) AS units
  FROM projects p`;

export async function getProjects(locale: Locale) {
  const rows = await queryRows<ProjectRow>(`${PROJECT_SELECT} ORDER BY p.sort_order, p.name_en`);
  return { items: rows.map((r) => presentProject(r, locale)) };
}

async function findProject(id: string) {
  const row = isUuid(id) ? await queryOne<ProjectRow>(`${PROJECT_SELECT} WHERE p.id = $1`, [id]) : null;
  if (!row) throw new AppError("PROJECT_NOT_FOUND", "Project not found");
  return row;
}

export async function editProject(id: string, changes: UpdateProjectBody, userId: string, locale: Locale) {
  const before = await findProject(id);
  await db.query(
    `UPDATE projects SET name_en = $2, name_ar = $3, location_en = $4, location_ar = $5, kind = $6, mix = $7, updated_by = $8 WHERE id = $1`,
    [
      id,
      changes.nameEn ?? before.name_en,
      changes.nameAr ?? before.name_ar,
      changes.locationEn ?? before.location_en,
      changes.locationAr ?? before.location_ar,
      changes.kind ?? before.kind,
      JSON.stringify(changes.mix ?? before.mix),
      userId,
    ],
  );
  return { before: presentProject(before, locale), after: presentProject(await findProject(id), locale) };
}

// ---------------------------------------------------------------- units

interface UnitRow {
  id: string;
  project_id: string;
  project_code: string;
  project_name_en: string;
  project_name_ar: string;
  code: string;
  type: string;
  bedrooms: number | null;
  size_sqm: string | null;
  rent_monthly: number | null;
  sale_price: string | null;
  status: string;
  notes: string;
  updated_at: Date;
}
type UnitStampRow = UnitRow & StampRow;

const presentUnit = (r: UnitStampRow, locale: Locale) => ({
  id: r.id,
  project: { id: r.project_id, code: r.project_code, name: pick(r.project_name_en, r.project_name_ar, locale) },
  code: r.code,
  type: r.type,
  bedrooms: r.bedrooms,
  sizeSqm: r.size_sqm == null ? null : Number(r.size_sqm),
  rentMonthly: r.rent_monthly,
  salePrice: r.sale_price == null ? null : Number(r.sale_price),
  status: r.status,
  notes: r.notes,
  // The client renting, owning or bought it: comes with Clients
  client: null,
  updatedAt: r.updated_at.toISOString(),
  ...presentStamp(r),
});

const UNIT_SELECT = `
  SELECT u.id, u.project_id, p.code AS project_code, p.name_en AS project_name_en, p.name_ar AS project_name_ar,
         u.code, u.type, u.bedrooms, u.size_sqm, u.rent_monthly, u.sale_price, u.status, u.notes, u.updated_at, ${stampSql("u")}
  FROM units u JOIN projects p ON p.id = u.project_id`;

const UNIT_SORT: Record<UnitsQuery["sortBy"], string> = {
  code: "u.code",
  project: "p.sort_order",
  size: "u.size_sqm",
  rent: "u.rent_monthly",
  status: "u.status",
  updatedAt: "u.updated_at",
};

export async function listUnits(query: UnitsQuery, locale: Locale) {
  const q = { where: ["u.deleted_at IS NULL"], values: [] as unknown[] };
  if (query.projectId) {
    q.values.push(query.projectId);
    q.where.push(`u.project_id = $${q.values.length}`);
  }
  if (query.status) {
    q.values.push(query.status);
    q.where.push(`u.status = $${q.values.length}`);
  }
  if (query.type) {
    q.values.push(query.type);
    q.where.push(`u.type = $${q.values.length}`);
  }
  textFilter(q, "u.code", query.search);
  const where = `WHERE ${q.where.join(" AND ")}`;
  const order = `${UNIT_SORT[query.sortBy]} ${query.sortDir} NULLS LAST, u.code`;
  const [rows, count] = await Promise.all([
    queryRows<UnitRow>(`${UNIT_SELECT} ${where} ORDER BY ${order} LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`, q.values),
    queryOne<{ n: number }>(`SELECT count(*)::int AS n FROM units u ${where}`, q.values),
  ]);
  return { items: rows.map((r) => presentUnit(r, locale)), total: count!.n, page: query.page, pageSize: query.pageSize };
}

async function findUnit(id: string) {
  const row = isUuid(id) ? await queryOne<UnitRow>(`${UNIT_SELECT} WHERE u.id = $1 AND u.deleted_at IS NULL`, [id]) : null;
  if (!row) throw new AppError("UNIT_NOT_FOUND", "Unit not found");
  return row;
}

const codeTaken = () => new AppError("UNIT_CODE_EXISTS", "Another unit already has this code");

export async function addUnit(input: UnitBody, userId: string, locale: Locale) {
  await findProject(input.projectId);
  try {
    const row = await queryOne<{ id: string }>(
      `INSERT INTO units (project_id, code, type, bedrooms, size_sqm, rent_monthly, sale_price, status, notes, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10) RETURNING id`,
      [input.projectId, input.code, input.type, input.bedrooms, input.sizeSqm, input.rentMonthly, input.salePrice, input.status, input.notes, userId],
    );
    return presentUnit(await findUnit(row!.id), locale);
  } catch (error) {
    if (isUniqueViolation(error)) throw codeTaken();
    throw error;
  }
}

export async function editUnit(id: string, changes: UpdateUnitBody, userId: string, locale: Locale) {
  const before = await findUnit(id);
  if (changes.projectId && changes.projectId !== before.project_id) await findProject(changes.projectId);
  const keep = <T>(value: T | undefined, current: T) => (value === undefined ? current : value);
  try {
    await db.query(
      `UPDATE units SET project_id = $2, code = $3, type = $4, bedrooms = $5, size_sqm = $6, rent_monthly = $7, sale_price = $8,
              status = $9, notes = $10, updated_by = $11 WHERE id = $1`,
      [
        id,
        keep(changes.projectId, before.project_id),
        keep(changes.code, before.code),
        keep(changes.type, before.type),
        keep(changes.bedrooms, before.bedrooms),
        changes.sizeSqm === undefined ? before.size_sqm : changes.sizeSqm,
        keep(changes.rentMonthly, before.rent_monthly),
        changes.salePrice === undefined ? before.sale_price : changes.salePrice,
        keep(changes.status, before.status),
        keep(changes.notes, before.notes),
        userId,
      ],
    );
  } catch (error) {
    if (isUniqueViolation(error)) throw codeTaken();
    throw error;
  }
  return { before: presentUnit(before, locale), after: presentUnit(await findUnit(id), locale) };
}

/** Deleted: gone from the lists, kept in the database. */
export async function removeUnit(id: string, userId: string) {
  const unit = await findUnit(id);
  await db.query(`UPDATE units SET deleted_at = now(), deleted_by = $2 WHERE id = $1`, [id, userId]);
  return { id, code: unit.code, deleted: true };
}
