import { z } from "zod";
import { audit } from "@/lib/audit";
import { db, queryOne, queryRows, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { created, ok } from "@/lib/response";
import { refreshWebsite } from "@/lib/website";
import { requirePermission } from "@/middleware/auth.middleware";
import { assertInList } from "@/modules/lists/lists";
import { keepVideo } from "@/modules/media/library";
import { parseBody, parseWith, route } from "@/middleware/route";
import { isUuid } from "@/utils/validation";
import { presentStamp, stampSql, type StampRow } from "@/lib/stamp";
import { ITEM_SCHEMAS, ITEM_SECTIONS, LIST_FIELDS, SECTION_KEYS, SECTION_SCHEMAS, sectionPermission, type ItemSection, type SectionKey } from "./schemas";

// Website sections: the settings-style sections (one JSON document each, every save kept in the history)
// and the list sections (one row per item: shown or hidden, in order). Each is checked against its
// schema (./schemas). General Settings needs settings.manage, the rest website.content.

const sectionKey = (key: string) => {
  if (!SECTION_KEYS.includes(key as SectionKey)) throw new AppError("SECTION_NOT_FOUND", "Website section not found");
  return key as SectionKey;
};
const itemSection = (section: string) => {
  if (!ITEM_SECTIONS.includes(section as ItemSection)) throw new AppError("SECTION_NOT_FOUND", "Website section not found");
  return section as ItemSection;
};

/** An item's sector, partner type or album is a choice of its drop-down list (or the one it already had) */
async function checkListField(section: ItemSection, data: Record<string, unknown>, before?: Record<string, unknown>) {
  const rule = LIST_FIELDS[section];
  if (rule) await assertInList(rule[1], [data[rule[0]] as string], rule[2], [before?.[rule[0]] as string]);
}

// ---------------------------------------------------------------- settings-style sections

interface SectionRow {
  key: string;
  id: string;
  data: Record<string, unknown>;
  updated_at: Date;
  updated_by_name: string | null;
}

const presentSection = (r: SectionRow) => ({ key: r.key, id: r.id, data: r.data, updatedAt: r.updated_at.toISOString(), updatedBy: r.updated_by_name });

async function findSection(key: SectionKey) {
  const row = await queryOne<SectionRow>(
    `SELECT s.key, s.id, s.data, s.updated_at, u.name AS updated_by_name FROM site_sections s LEFT JOIN users u ON u.id = s.updated_by WHERE s.key = $1`,
    [key],
  );
  if (!row) throw new AppError("SECTION_NOT_FOUND", "This section hasn't been set up yet (run the seeds)");
  return row;
}

// GET /api/v1/website/sections/:key -> { key, id, data, updatedAt, updatedBy }
export const getSection = route<{ key: string }>(async ({ params, user }) => {
  const key = sectionKey(params.key);
  requirePermission(user, sectionPermission(key));
  return ok(presentSection(await findSection(key)));
});

// PUT /api/v1/website/sections/:key  { data } -> the section (checked against its schema; the old version goes to the history)
export const saveSection = route<{ key: string }>(async ({ req, params, user }) => {
  const key = sectionKey(params.key);
  requirePermission(user, sectionPermission(key));
  const { data } = await parseBody(req, z.object({ data: z.unknown() }));
  const clean = parseWith(SECTION_SCHEMAS[key] as z.ZodType<Record<string, unknown>>, data);
  await withTransaction(async (tx) => {
    const updated = await tx.query(`UPDATE site_sections SET data = $2, updated_by = $3, updated_at = now() WHERE key = $1`, [key, JSON.stringify(clean), user.id]);
    if (!updated.rowCount) throw new AppError("SECTION_NOT_FOUND", "This section hasn't been set up yet (run the seeds)");
    await tx.query(`INSERT INTO site_section_history (key, data, saved_by) VALUES ($1, $2, $3)`, [key, JSON.stringify(clean), user.id]);
    // The newest 50 saves of a section are kept
    await tx.query(
      `DELETE FROM site_section_history WHERE key = $1 AND id NOT IN (SELECT id FROM site_section_history WHERE key = $1 ORDER BY saved_at DESC, id DESC LIMIT 50)`,
      [key],
    );
    await audit(req, user.id, { action: "site.section.save", entityType: "site_section", summary: key }, tx);
  });
  await refreshWebsite(["site"]);
  return ok(presentSection(await findSection(key)));
});

// GET /api/v1/website/sections/:key/history -> [{ id, savedAt, savedBy }] newest first (up to 50)
export const sectionHistory = route<{ key: string }>(async ({ params, user }) => {
  const key = sectionKey(params.key);
  requirePermission(user, sectionPermission(key));
  const rows = await queryRows<{ id: string; saved_at: Date; saved_by: string | null }>(
    `SELECT h.id::text, h.saved_at, u.name AS saved_by FROM site_section_history h LEFT JOIN users u ON u.id = h.saved_by
     WHERE h.key = $1 ORDER BY h.saved_at DESC, h.id DESC`,
    [key],
  );
  return ok(rows.map((r) => ({ id: r.id, savedAt: r.saved_at.toISOString(), savedBy: r.saved_by })));
});

// ---------------------------------------------------------------- list sections

interface ItemRow {
  id: string;
  data: Record<string, unknown>;
  is_visible: boolean;
  sort_order: number;
  updated_at: Date;
}

const presentItem = (r: ItemRow & StampRow) => ({ id: r.id, data: r.data, isVisible: r.is_visible, updatedAt: r.updated_at.toISOString(), ...presentStamp(r) });
const ITEM_COLUMNS = `id, data, is_visible, sort_order, updated_at, ${stampSql("site_items")}`;
const listItems = (section: ItemSection) =>
  queryRows<ItemRow>(`SELECT ${ITEM_COLUMNS} FROM site_items WHERE section = $1 ORDER BY sort_order, created_at`, [section]);
const content = { permission: "website.content" };
const itemBody = (section: ItemSection) => z.object({ data: ITEM_SCHEMAS[section] as z.ZodType<Record<string, unknown>>, isVisible: z.boolean().default(true) });

async function findItem(section: ItemSection, id: string) {
  const row = isUuid(id)
    ? await queryOne<ItemRow>(`SELECT ${ITEM_COLUMNS} FROM site_items WHERE section = $1 AND id = $2`, [section, id])
    : null;
  if (!row) throw new AppError("ITEM_NOT_FOUND", "Item not found");
  return row;
}

// GET /api/v1/website/items/:section -> [items] in the website's order
export const getItems = route<{ section: string }>(async ({ params }) => ok((await listItems(itemSection(params.section))).map(presentItem)), content);

// POST /api/v1/website/items/:section  { data, isVisible } -> the item, last in the order
export const createItem = route<{ section: string }>(async ({ req, params, user }) => {
  const section = itemSection(params.section);
  const body = await parseBody(req, itemBody(section));
  await checkListField(section, body.data);
  const row = await queryOne<ItemRow>(
    `INSERT INTO site_items (section, data, is_visible, sort_order, created_by, updated_by)
     VALUES ($1, $2, $3, (SELECT COALESCE(max(sort_order), 0) + 10 FROM site_items WHERE section = $1), $4, $4)
     RETURNING ${ITEM_COLUMNS}`,
    [section, JSON.stringify(body.data), body.isVisible, user.id],
  );
  if (section === "gallery") await keepVideo(body.data, user.id, db);
  await audit(req, user.id, { action: "site.item.create", entityType: "site_item", entityId: row!.id, summary: section });
  await refreshWebsite(["site"]);
  return created(presentItem(row!));
}, content);

// PATCH /api/v1/website/items/:section/:id  { data?, isVisible? } -> the item
export const updateItem = route<{ section: string; id: string }>(async ({ req, params, user }) => {
  const section = itemSection(params.section);
  const body = await parseBody(req, itemBody(section).partial());
  const before = await findItem(section, params.id);
  if (body.data) await checkListField(section, body.data, before.data);
  const row = await queryOne<ItemRow>(
    `UPDATE site_items SET data = $3, is_visible = $4, updated_by = $5 WHERE section = $1 AND id = $2 RETURNING ${ITEM_COLUMNS}`,
    [section, params.id, JSON.stringify(body.data ?? before.data), body.isVisible ?? before.is_visible, user.id],
  );
  if (section === "gallery" && body.data) await keepVideo(body.data, user.id, db);
  await audit(req, user.id, {
    action: "site.item.update",
    entityType: "site_item",
    entityId: params.id,
    summary: section,
    changes: body.isVisible !== undefined && body.isVisible !== before.is_visible ? { isVisible: [before.is_visible, body.isVisible] } : null,
  });
  await refreshWebsite(["site"]);
  return ok(presentItem(row!));
}, content);

// PUT /api/v1/website/items/:section/order  { ids } -> [items] in the new order
export const orderItems = route<{ section: string }>(async ({ req, params, user }) => {
  const section = itemSection(params.section);
  const { ids } = await parseBody(req, z.object({ ids: z.array(z.string().uuid()).min(1).max(500) }));
  await withTransaction(async (tx) => {
    for (const [i, id] of ids.entries()) await tx.query(`UPDATE site_items SET sort_order = $3, updated_by = $4 WHERE section = $1 AND id = $2`, [section, id, (i + 1) * 10, user.id]);
  });
  await audit(req, user.id, { action: "site.item.reorder", entityType: "site_item", summary: section });
  await refreshWebsite(["site"]);
  return ok((await listItems(section)).map(presentItem));
}, content);

// DELETE /api/v1/website/items/:section/:id -> { deleted: true }
export const deleteItem = route<{ section: string; id: string }>(async ({ req, params, user }) => {
  const section = itemSection(params.section);
  await findItem(section, params.id);
  await queryOne(`DELETE FROM site_items WHERE section = $1 AND id = $2`, [section, params.id]);
  await audit(req, user.id, { action: "site.item.delete", entityType: "site_item", entityId: params.id, summary: section });
  await refreshWebsite(["site"]);
  return ok({ deleted: true });
}, content);
