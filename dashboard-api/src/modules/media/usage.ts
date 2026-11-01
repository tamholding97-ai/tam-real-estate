import { db, queryRows, type Queryable } from "@/lib/db";

// Where the Saved Gallery's photos and videos are used. Each place keeps a photo's address (or the
// address of one of its sizes) and a video's link, so this reads every place that can show one: the
// listings' photos, the articles' and documents' covers, the projects' photos, the website sections and
// their items, and the videos' covers. It's a small amount of data, read in one go.

type Bi = { en: string; ar: string };
/** One place a photo or video is shown */
export type Use =
  | { area: "listing" | "article" | "document" | "project"; id: string; name: Bi }
  | { area: "section"; key: string }
  | { area: "item"; section: string; id: string; name: Bi }
  | { area: "video"; id: string; name: Bi };

/** Every text value in a JSON value */
function* strings(value: unknown): Generator<string> {
  if (typeof value === "string") yield value;
  else if (Array.isArray(value)) for (const v of value) yield* strings(v);
  else if (value && typeof value === "object") for (const v of Object.values(value)) yield* strings(v);
}

/** The same JSON value with each text in `map` replaced */
function replaced(value: unknown, map: Map<string, string>): unknown {
  if (typeof value === "string") return map.get(value) ?? value;
  if (Array.isArray(value)) return value.map((v) => replaced(v, map));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaced(v, map)]));
  return value;
}

const bi = (en: unknown, ar: unknown): Bi => ({ en: String(en ?? ""), ar: String(ar ?? "") });
/** A list item's name: a company's or partner's name, a field's or gallery item's title */
const itemName = (data: Record<string, unknown>) => {
  const n = (data.name ?? data.title) as Partial<Bi> | undefined;
  return bi(n?.en, n?.ar);
};

/** address or video link -> the places that show it */
export async function usageIndex(q: Queryable = db) {
  const [listings, articles, documents, projects, sections, items, videos] = await Promise.all([
    queryRows<{ id: string; name_en: string; name_ar: string; photos: unknown }>(`SELECT id, name_en, name_ar, photos FROM listings`, [], q),
    queryRows<{ id: string; title_en: string; title_ar: string; cover: string }>(`SELECT id, title_en, title_ar, cover FROM articles WHERE cover <> ''`, [], q),
    queryRows<{ id: string; title_en: string; title_ar: string; cover: string }>(
      `SELECT id, title_en, title_ar, cover FROM website_documents WHERE cover <> '' AND deleted_at IS NULL`,
      [],
      q,
    ),
    queryRows<{ id: string; name_en: string; name_ar: string; image: string }>(`SELECT id, name_en, name_ar, image FROM projects WHERE image <> ''`, [], q),
    queryRows<{ key: string; data: unknown }>(`SELECT key, data FROM site_sections`, [], q),
    queryRows<{ id: string; section: string; data: Record<string, unknown> }>(`SELECT id, section, data FROM site_items`, [], q),
    queryRows<{ id: string; alt_en: string; alt_ar: string; src: string }>(
      `SELECT id, alt_en, alt_ar, src FROM media WHERE type = 'video' AND src <> '' AND deleted_at IS NULL`,
      [],
      q,
    ),
  ]);
  const index = new Map<string, Use[]>();
  const add = (address: string, use: Use) => {
    if (!address) return;
    const list = index.get(address) ?? [];
    list.push(use);
    index.set(address, list);
  };
  for (const l of listings) for (const s of strings(l.photos)) add(s, { area: "listing", id: l.id, name: bi(l.name_en, l.name_ar) });
  for (const a of articles) add(a.cover, { area: "article", id: a.id, name: bi(a.title_en, a.title_ar) });
  for (const d of documents) add(d.cover, { area: "document", id: d.id, name: bi(d.title_en, d.title_ar) });
  for (const p of projects) add(p.image, { area: "project", id: p.id, name: bi(p.name_en, p.name_ar) });
  for (const s of sections) for (const v of strings(s.data)) add(v, { area: "section", key: s.key });
  for (const i of items) for (const v of strings(i.data)) add(v, { area: "item", section: i.section, id: i.id, name: itemName(i.data) });
  for (const v of videos) add(v.src, { area: "video", id: v.id, name: bi(v.alt_en, v.alt_ar) });
  return index;
}

/** The places that show any of `addresses`, each once */
export function usesOf(index: Map<string, Use[]>, addresses: string[]) {
  const seen = new Map<string, Use>();
  for (const a of new Set(addresses)) {
    for (const u of index.get(a) ?? []) seen.set(u.area === "section" ? `section:${u.key}` : `${u.area}:${u.id}`, u);
  }
  return [...seen.values()];
}

/**
 * Points every place that shows an old address (or link) at its new one: a replaced photo, or a video
 * whose link changed. Returns the website parts to refresh.
 */
export async function replaceAddresses(map: Map<string, string>, tx: Queryable) {
  const olds = [...map.keys()].filter((k) => k && map.get(k) !== k);
  const tags = new Set<string>();
  if (!olds.length) return tags;
  // Rows whose text holds one of the old addresses (checked exactly below)
  const like = olds.map((o) => `%${o.replace(/[\\%_]/g, "\\$&")}%`);
  const json = async (table: string, key: string, column: string, tag: string | null) => {
    const rows = await queryRows<{ k: string; v: unknown }>(`SELECT ${key} AS k, ${column} AS v FROM ${table} WHERE ${column}::text LIKE ANY($1)`, [like], tx);
    for (const r of rows) {
      const next = replaced(r.v, map);
      if (JSON.stringify(next) === JSON.stringify(r.v)) continue;
      await tx.query(`UPDATE ${table} SET ${column} = $2 WHERE ${key} = $1`, [r.k, JSON.stringify(next)]);
      if (tag) tags.add(tag);
    }
  };
  await json("listings", "id", "photos", "listings");
  await json("site_sections", "key", "data", "site");
  await json("site_items", "id", "data", "site");
  const text = async (table: string, column: string, tag: string | null, where = "true") => {
    for (const old of olds) {
      const res = await tx.query(`UPDATE ${table} SET ${column} = $2 WHERE ${column} = $1 AND ${where}`, [old, map.get(old)]);
      if (res.rowCount && tag) tags.add(tag);
    }
  };
  await text("articles", "cover", "articles");
  await text("website_documents", "cover", null);
  await text("projects", "image", null);
  // The videos' covers
  await text("media", "src", null, "type = 'video'");
  return tags;
}
