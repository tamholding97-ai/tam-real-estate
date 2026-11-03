import { z } from "zod";
import { audit } from "@/lib/audit";
import { db, queryOne, queryRows, withTransaction, type Queryable } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { refreshWebsite } from "@/lib/website";
import { presentStamp, stampSql, type StampRow } from "@/lib/stamp";
import { parseBody, route } from "@/middleware/route";

// Drop-down lists (the prototype's Drop-down Lists page): property types, locations, amenities, viewing
// times, contact form interests, article categories, company sectors, partner types, gallery albums and
// request outcomes. Records keep a choice's code; its labels can change, and a choice turned off is no
// longer offered but stays on the records that have it. The other modules check codes with assertInList.

export const LIST_KEYS = ["ptype", "loc", "amen", "slot", "interest", "cat", "sector", "partner", "album", "outcome"] as const;
export type ListKey = (typeof LIST_KEYS)[number];
const CODE = /^[a-z][a-z0-9]{1,29}$/;
/** A choice's code, as kept on the records (the lists check it exists) */
export const listCode = z.string().trim().regex(CODE, "Choose from the list");

// How many records use each code ("interest" isn't kept: the contact form sends it in its message)
const USAGE: Partial<Record<ListKey, string>> = {
  ptype: `SELECT t AS code, count(*)::int AS n FROM listings, unnest(types) t GROUP BY t`,
  loc: `SELECT location AS code, count(*)::int AS n FROM listings GROUP BY location`,
  amen: `SELECT a AS code, count(*)::int AS n FROM listings, unnest(amenities) a GROUP BY a`,
  slot: `SELECT s AS code, count(DISTINCT id)::int AS n FROM property_requests, unnest(ARRAY[time_slot, scheduled_slot]) s WHERE s IS NOT NULL GROUP BY s`,
  cat: `SELECT category AS code, count(*)::int AS n FROM articles GROUP BY category`,
  sector: `SELECT data->>'sector' AS code, count(*)::int AS n FROM site_items WHERE section = 'companies' GROUP BY 1`,
  partner: `SELECT data->>'type' AS code, count(*)::int AS n FROM site_items WHERE section = 'partners' GROUP BY 1`,
  album: `SELECT data->>'album' AS code, count(*)::int AS n FROM site_items WHERE section = 'gallery' GROUP BY 1`,
  outcome: `SELECT outcome AS code, count(*)::int AS n FROM property_requests WHERE outcome IS NOT NULL GROUP BY outcome`,
};

interface ItemRow {
  list: ListKey;
  code: string;
  label_en: string;
  label_ar: string;
  is_active: boolean;
}

async function usage(list: ListKey, q: Queryable = db) {
  const sql = USAGE[list];
  if (!sql) return new Map<string, number>();
  return new Map((await queryRows<{ code: string; n: number }>(sql, [], q)).map((r) => [r.code, r.n]));
}

async function presentList(list: ListKey, rows: (ItemRow & StampRow)[], q?: Queryable) {
  const used = await usage(list, q);
  return rows
    .filter((r) => r.list === list)
    .map((r) => ({ code: r.code, en: r.label_en, ar: r.label_ar, isActive: r.is_active, used: USAGE[list] ? (used.get(r.code) ?? 0) : null, ...presentStamp(r) }));
}

const allRows = (q: Queryable = db) =>
  queryRows<ItemRow & StampRow>(`SELECT list, code, label_en, label_ar, is_active, ${stampSql("list_items", { createdAt: false })} FROM list_items ORDER BY list, sort_order, code`, [], q);

/**
 * Throws unless each code is a choice of the list that's turned on, or one the record already had (`keep`).
 * `what` names the field in the message.
 */
export async function assertInList(list: ListKey, codes: (string | null | undefined)[], what: string, keep: (string | null | undefined)[] = [], q: Queryable = db) {
  const wanted = [...new Set(codes.filter((c): c is string => Boolean(c)))];
  if (!wanted.length) return;
  const rows = await queryRows<{ code: string; is_active: boolean }>(`SELECT code, is_active FROM list_items WHERE list = $1 AND code = ANY($2)`, [list, wanted], q);
  const found = new Map(rows.map((r) => [r.code, r.is_active]));
  const bad = wanted.find((c) => !(found.get(c) || (found.has(c) && keep.includes(c))));
  if (bad) throw new AppError("LIST_CHOICE_INVALID", `${what}: "${bad}" isn't one of the choices. Pick another.`);
}

/** The first choice that's turned on (a new record's starting value) */
export async function firstChoice(list: ListKey, q: Queryable = db) {
  const row = await queryOne<{ code: string }>(`SELECT code FROM list_items WHERE list = $1 AND is_active ORDER BY sort_order, code LIMIT 1`, [list], q);
  if (!row) throw new AppError("LIST_EMPTY", "This drop-down list has no choices turned on");
  return row.code;
}

// ---------------------------------------------------------------- routes

// GET /api/v1/lists -> { ptype: [{ code, en, ar, isActive, used }], loc: […], … }  (any signed-in admin: the forms use them)
export const getLists = route(async () => {
  const rows = await allRows();
  const out: Record<string, unknown> = {};
  for (const list of LIST_KEYS) out[list] = await presentList(list, rows);
  return ok(out);
});

const label = z.string().trim().min(1, "Every choice needs an English and an Arabic label").max(60);
const saveBody = z.object({
  items: z
    .array(z.object({ code: listCode.optional(), en: label, ar: label, isActive: z.boolean().default(true) }))
    .min(1)
    .max(100)
    .refine((items) => items.some((i) => i.isActive), "Keep at least one choice turned on"),
});

/** "Shops & dining" -> "shopsdining" (letters and digits only, as the records' checks need) */
const codeFrom = (en: string) => {
  const base = en.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "").replace(/^[0-9]+/, "").slice(0, 26);
  return base.length >= 2 ? base : `item${base}`;
};

// PUT /api/v1/lists/:key  { items: [{ code?, en, ar, isActive }] } -> the list, in this order. A new choice
// (no code) gets one from its English label; a choice left out is removed, unless records use it.
export const saveList = route<{ key: string }>(
  async ({ req, params, user }) => {
    const list = LIST_KEYS.find((k) => k === params.key);
    if (!list) throw new AppError("LIST_NOT_FOUND", "Drop-down list not found");
    const { items } = await parseBody(req, saveBody);
    const result = await withTransaction(async (tx) => {
      const current = (await allRows(tx)).filter((r) => r.list === list);
      const known = new Set(current.map((r) => r.code));
      const sent = items.filter((i) => i.code).map((i) => i.code!);
      const unknown = sent.find((c) => !known.has(c));
      if (unknown) throw new AppError("VALIDATION_ERROR", `"${unknown}" isn't in this list. Reload the page.`);
      if (new Set(sent).size !== sent.length) throw new AppError("VALIDATION_ERROR", "A choice is in the list twice");
      const used = await usage(list, tx);
      const removed = current.filter((r) => !sent.includes(r.code));
      const busy = removed.find((r) => (used.get(r.code) ?? 0) > 0);
      if (busy) throw new AppError("LIST_ITEM_IN_USE", `"${busy.label_en}" is in use, so it can't be removed. Turn it off instead.`);

      const taken = new Set(sent);
      if (removed.length) await tx.query(`DELETE FROM list_items WHERE list = $1 AND code = ANY($2)`, [list, removed.map((r) => r.code)]);
      for (const [i, item] of items.entries()) {
        let code = item.code;
        if (!code) {
          const base = codeFrom(item.en);
          code = base;
          for (let n = 2; taken.has(code) || known.has(code); n++) code = `${base}${n}`;
          taken.add(code);
        }
        await tx.query(
          `INSERT INTO list_items (list, code, label_en, label_ar, is_active, sort_order, updated_by, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
           ON CONFLICT (list, code) DO UPDATE SET label_en = $3, label_ar = $4, is_active = $5, sort_order = $6, updated_by = $7, updated_at = now()`,
          [list, code, item.en, item.ar, item.isActive, (i + 1) * 10, user.id],
        );
      }
      return presentList(list, await allRows(tx), tx);
    });
    await audit(req, user.id, { action: "list.save", entityType: "list", summary: list });
    await refreshWebsite(["lists"]);
    return ok(result);
  },
  { permission: "lists.manage" },
);
