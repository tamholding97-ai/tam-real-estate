import { z } from "zod";
import type { Locale } from "@/config/constants";
import { audit, diff } from "@/lib/audit";
import { queryOne, queryRows, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { created, ok } from "@/lib/response";
import { refreshWebsite, websiteAsset } from "@/lib/website";
import { parseBody, route } from "@/middleware/route";
import { assertInList, listCode } from "@/modules/lists/lists";
import { presentStamp, stampSql, type StampRow } from "@/lib/stamp";
import { isUuid } from "@/utils/validation";

// The blog (the prototype's Blog page): articles in English and Arabic with a cover, a category, a read
// time, shown or hidden, and one featured article. The body is plain text: blank lines between
// paragraphs, "## " starts a heading. Saved changes are live on the website.

const content = { permission: "website.content" };

const text = (max: number) => z.string().trim().max(max);
const fields = {
  // A code of the "Article categories" drop-down list
  category: listCode,
  titleEn: text(120).min(1, "Enter the title in English"),
  titleAr: text(120).min(1, "Enter the title in Arabic"),
  excerptEn: text(300).min(1, "Enter the summary in English"),
  excerptAr: text(300).min(1, "Enter the summary in Arabic"),
  bodyEn: text(12000).min(1, "Write the article in English"),
  bodyAr: text(12000).min(1, "Write the article in Arabic"),
  readMinutes: z.number().int().min(1).max(60),
  cover: text(500),
  isVisible: z.boolean(),
  isFeatured: z.boolean(),
};
const createBody = z.object({
  ...fields,
  // Optional: made from the English title when left out
  slug: z.string().trim().regex(/^[a-z0-9][a-z0-9-]{0,79}$/, "Use lowercase letters, numbers and dashes").optional(),
  cover: fields.cover.default(""),
  isVisible: fields.isVisible.default(true),
  isFeatured: fields.isFeatured.default(false),
  readMinutes: fields.readMinutes.default(3),
});
const updateBody = z.object(fields).partial();

const COLUMNS: Record<keyof typeof fields, string> = {
  category: "category",
  titleEn: "title_en",
  titleAr: "title_ar",
  excerptEn: "excerpt_en",
  excerptAr: "excerpt_ar",
  bodyEn: "body_en",
  bodyAr: "body_ar",
  readMinutes: "read_minutes",
  cover: "cover",
  isVisible: "is_visible",
  isFeatured: "is_featured",
};

interface ArticleRow {
  id: string;
  slug: string;
  category: string;
  title_en: string;
  title_ar: string;
  excerpt_en: string;
  excerpt_ar: string;
  body_en: string;
  body_ar: string;
  read_minutes: number;
  cover: string;
  is_visible: boolean;
  is_featured: boolean;
  published_at: Date;
  updated_at: Date;
  updated_by_name: string | null;
}

const SELECT = `SELECT a.*, u.name AS updated_by_name, ${stampSql("a")} FROM articles a LEFT JOIN users u ON u.id = a.updated_by`;
const pick = (en: string, ar: string, locale: Locale) => (locale === "ar" ? ar || en : en);

const present = (r: ArticleRow & StampRow, locale: Locale) => ({
  id: r.id,
  slug: r.slug,
  category: r.category,
  title: pick(r.title_en, r.title_ar, locale),
  titleEn: r.title_en,
  titleAr: r.title_ar,
  excerptEn: r.excerpt_en,
  excerptAr: r.excerpt_ar,
  bodyEn: r.body_en,
  bodyAr: r.body_ar,
  readMinutes: r.read_minutes,
  cover: r.cover,
  coverPreview: r.cover ? websiteAsset(r.cover) : null,
  isVisible: r.is_visible,
  isFeatured: r.is_featured,
  publishedAt: r.published_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
  updatedBy: r.updated_by_name,
  ...presentStamp(r),
});

async function findArticle(id: string) {
  const row = isUuid(id) ? await queryOne<ArticleRow>(`${SELECT} WHERE a.id = $1`, [id]) : null;
  if (!row) throw new AppError("ARTICLE_NOT_FOUND", "Article not found");
  return row;
}

/** The blog always shows one featured article while there are any: the newest shown one */
const keepOneFeatured = (tx: { query: (q: string) => Promise<unknown> }) =>
  tx.query(
    `UPDATE articles SET is_featured = true
     WHERE id = (SELECT id FROM articles ORDER BY is_visible DESC, published_at DESC LIMIT 1)
       AND NOT EXISTS (SELECT 1 FROM articles WHERE is_featured)`,
  );

// GET /api/v1/website/articles -> [articles]: the featured one first, then the newest
export const list = route(async ({ locale }) => {
  const rows = await queryRows<ArticleRow>(`${SELECT} ORDER BY a.is_featured DESC, a.published_at DESC`);
  return ok(rows.map((r) => present(r, locale)));
}, content);

// GET /api/v1/website/articles/:id
export const get = route<{ id: string }>(async ({ params, locale }) => ok(present(await findArticle(params.id), locale)), content);

// POST /api/v1/website/articles  { category, titleEn, …, slug? } -> the article
export const create = route(async ({ req, user, locale }) => {
  const body = await parseBody(req, createBody);
  await assertInList("cat", [body.category], "Category");
  const base =
    body.slug ??
    (body.titleEn
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70) || "article");
  const taken = new Set((await queryRows<{ slug: string }>(`SELECT slug FROM articles WHERE slug LIKE $1`, [`${base}%`])).map((r) => r.slug));
  if (body.slug && taken.has(body.slug)) throw new AppError("ARTICLE_SLUG_EXISTS", "Another article already uses this web address");
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  const id = await withTransaction(async (tx) => {
    if (body.isFeatured) await tx.query(`UPDATE articles SET is_featured = false WHERE is_featured`);
    const row = await tx.query<{ id: string }>(
      `INSERT INTO articles (slug, category, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, read_minutes, cover, is_visible, is_featured, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13) RETURNING id`,
      [slug, body.category, body.titleEn, body.titleAr, body.excerptEn, body.excerptAr, body.bodyEn, body.bodyAr, body.readMinutes, body.cover, body.isVisible, body.isFeatured, user.id],
    );
    await keepOneFeatured(tx);
    return row.rows[0].id;
  });
  await audit(req, user.id, { action: "article.create", entityType: "article", entityId: id, summary: body.titleEn });
  await refreshWebsite(["articles"]);
  return created(present(await findArticle(id), locale));
}, content);

// PATCH /api/v1/website/articles/:id  (any field) -> the article. Featuring one un-features the other.
export const update = route<{ id: string }>(async ({ req, params, user, locale }) => {
  const changes = await parseBody(req, updateBody);
  const before = await findArticle(params.id);
  await assertInList("cat", [changes.category], "Category", [before.category]);
  const sets: string[] = [];
  const values: unknown[] = [params.id];
  for (const [field, value] of Object.entries(changes) as [keyof typeof fields, unknown][]) {
    if (value === undefined) continue;
    values.push(value);
    sets.push(`${COLUMNS[field]} = $${values.length}`);
  }
  values.push(user.id);
  sets.push(`updated_by = $${values.length}`);
  await withTransaction(async (tx) => {
    if (changes.isFeatured) await tx.query(`UPDATE articles SET is_featured = false WHERE is_featured AND id <> $1`, [params.id]);
    await tx.query(`UPDATE articles SET ${sets.join(", ")} WHERE id = $1`, values);
    await keepOneFeatured(tx);
  });
  const after = present(await findArticle(params.id), locale);
  await audit(req, user.id, {
    action: "article.update",
    entityType: "article",
    entityId: params.id,
    summary: after.titleEn,
    changes: diff(present(before, locale), after, ["category", "titleEn", "titleAr", "excerptEn", "excerptAr", "readMinutes", "cover", "isVisible", "isFeatured"]),
  });
  await refreshWebsite(["articles"]);
  return ok(after);
}, content);

// DELETE /api/v1/website/articles/:id -> { deleted: true }
export const remove = route<{ id: string }>(async ({ req, params, user }) => {
  const article = await findArticle(params.id);
  await withTransaction(async (tx) => {
    await tx.query(`DELETE FROM articles WHERE id = $1`, [params.id]);
    await keepOneFeatured(tx);
  });
  await audit(req, user.id, { action: "article.delete", entityType: "article", entityId: params.id, summary: article.title_en });
  await refreshWebsite(["articles"]);
  return ok({ deleted: true });
}, content);
