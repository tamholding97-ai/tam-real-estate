import { stat, readFile, writeFile } from "node:fs/promises";
import { refreshWebsite } from "@/lib/website";
import path from "node:path";
import { z } from "zod";
import { env } from "@/config/env";
import { PAGE_SIZE_MAX, type Locale } from "@/config/constants";
import { audit, diff } from "@/lib/audit";
import { CSV_MAX_ROWS, csvResponse } from "@/lib/csv";
import { queryOne, queryRows, withTransaction } from "@/lib/db";
import { AppError, Errors } from "@/lib/errors";
import { created, ok } from "@/lib/response";
import { websiteAsset } from "@/lib/website";
import { requirePermission } from "@/middleware/auth.middleware";
import { parseBody, parseQuery, parseWith, route } from "@/middleware/route";
import { presentStamp, stampSql, type StampRow } from "@/lib/stamp";
import { isUuid, likePattern, optionalQuery, queryWithDefault } from "@/utils/validation";

// Company Profiles (the prototype's page): the documents on the website's Company Profile page (title,
// short name, description, cover, the file, shown or hidden, their order) and everyone who downloaded
// one. The files sit in the private DOCUMENTS_DIR, which the Mobile API sends them from after a visitor
// leaves their details. A deleted document is hidden and kept, so its downloads keep its name.

const content = { permission: "website.content" };
const MAX_FILE_BYTES = 40 * 1024 * 1024;
const documentsDir = () => path.resolve(env().DOCUMENTS_DIR || path.join(process.cwd(), "..", "documents"));

// ---------------------------------------------------------------- validation

const text = (max: number) => z.string().trim().max(max);
const fieldsBody = z.object({
  titleEn: text(90).min(1, "Enter the title in English"),
  titleAr: text(90).min(1, "Enter the title in Arabic"),
  shortEn: text(40).default(""),
  shortAr: text(40).default(""),
  descriptionEn: text(300).min(1, "Enter the description in English"),
  descriptionAr: text(300).min(1, "Enter the description in Arabic"),
  isActive: z.boolean().default(true),
  cover: text(500).default(""),
});
const updateBody = fieldsBody.partial();
const orderBody = z.object({ ids: z.array(z.string().uuid()).min(1).max(100) });
const downloadsQuery = z.object({
  page: queryWithDefault(z.coerce.number().int().min(1), 1),
  pageSize: queryWithDefault(z.coerce.number().int().min(1).max(PAGE_SIZE_MAX), 20),
  // Name, email or phone
  search: optionalQuery(z.string().trim().max(100)),
  document: optionalQuery(z.string().uuid()),
  format: optionalQuery(z.enum(["json", "csv"])),
});

// ---------------------------------------------------------------- files

/** What a file is, from its first bytes (never from its name): PDF, DOCX, DOC or plain text */
function fileKind(body: Buffer) {
  if (body.subarray(0, 5).toString("latin1") === "%PDF-") return "PDF";
  if (body.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) && body.includes("word/")) return "DOCX";
  if (body.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return "DOC";
  // Text: valid UTF-8 without control characters (besides tabs and line breaks)
  const sample = body.subarray(0, 64 * 1024);
  if (!sample.includes(0) && Buffer.from(sample.toString("utf8"), "utf8").equals(sample) && !/[\u0001-\u0008\u000e-\u001f]/.test(sample.toString("utf8"))) return "TXT";
  return null;
}

/** A PDF's page count (its /Type /Page objects); 0 when it can't tell */
const pdfPages = (body: Buffer) => (body.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

/** "Company Profile 2026.pdf" -> "Company-Profile-2026.pdf" (what visitors' downloads are called) */
function safeName(original: string, kind: string) {
  const ext = { PDF: "pdf", DOCX: "docx", DOC: "doc", TXT: "txt" }[kind]!;
  const base = path
    .parse(original)
    .name.normalize("NFKD")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 150);
  return `${base || "document"}.${ext}`;
}

/** Reads the uploaded file from a form, checks it and saves it in the documents folder */
async function saveUpload(form: FormData, key: string) {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new AppError("FILE_REQUIRED", "Choose the file visitors will download");
  if (file.size > MAX_FILE_BYTES) throw new AppError("FILE_TOO_LARGE", "The file can be up to 40 MB");
  const body = Buffer.from(await file.arrayBuffer());
  const kind = fileKind(body);
  if (!kind) throw new AppError("FILE_TYPE_NOT_ALLOWED", "Use a PDF, Word or text file");
  // Each document gets its own name, so replacing one never touches another's file
  let name = safeName(file.name, kind);
  const taken = await queryOne(`SELECT 1 FROM website_documents WHERE file_name = $1 AND key <> $2`, [name, key]);
  if (taken) name = `${key}-${name}`.slice(0, 200);
  await writeFile(path.join(documentsDir(), name), body);
  return { name, kind, size: body.length, pages: kind === "PDF" ? pdfPages(body) : 0 };
}

// ---------------------------------------------------------------- reading

interface DocumentRow {
  id: string;
  key: string;
  title_en: string;
  title_ar: string;
  short_en: string;
  short_ar: string;
  description_en: string;
  description_ar: string;
  file_name: string;
  file_type: string;
  file_size: string;
  pages: number;
  cover: string;
  is_active: boolean;
  sort_order: number;
  file_updated_at: Date;
  downloads: number;
  downloads_30: number;
}

const SELECT = `
  SELECT d.id, d.key, d.title_en, d.title_ar, d.short_en, d.short_ar, d.description_en, d.description_ar, d.file_name, d.file_type,
         d.file_size::text, d.pages, d.cover, d.is_active, d.sort_order, d.file_updated_at, ${stampSql("d")},
         (SELECT count(*)::int FROM document_requests r WHERE r.document_key = d.key) AS downloads,
         (SELECT count(*)::int FROM document_requests r WHERE r.document_key = d.key AND r.created_at > now() - interval '30 days') AS downloads_30
  FROM website_documents d`;

const pick = (en: string, ar: string, locale: Locale) => (locale === "ar" ? ar || en : en);

const present = (r: DocumentRow & StampRow, locale: Locale) => ({
  id: r.id,
  key: r.key,
  title: pick(r.title_en, r.title_ar, locale),
  short: pick(r.short_en, r.short_ar, locale) || pick(r.title_en, r.title_ar, locale),
  description: pick(r.description_en, r.description_ar, locale),
  titleEn: r.title_en,
  titleAr: r.title_ar,
  shortEn: r.short_en,
  shortAr: r.short_ar,
  descriptionEn: r.description_en,
  descriptionAr: r.description_ar,
  file: { name: r.file_name, type: r.file_type, size: Number(r.file_size), pages: r.pages, updatedAt: r.file_updated_at.toISOString() },
  ...presentStamp(r),
  cover: r.cover,
  coverPreview: r.cover ? websiteAsset(r.cover) : null,
  isActive: r.is_active,
  downloads: { total: r.downloads, last30Days: r.downloads_30 },
});

/** Documents from before the dashboard managed them get their size and page count from the file, once */
async function fillFileDetails(rows: DocumentRow[]) {
  for (const r of rows.filter((x) => Number(x.file_size) === 0)) {
    try {
      const file = path.join(documentsDir(), r.file_name);
      const size = (await stat(file)).size;
      const pages = r.file_type === "PDF" ? pdfPages(await readFile(file)) : 0;
      await queryOne(`UPDATE website_documents SET file_size = $2, pages = $3 WHERE id = $1`, [r.id, size, pages]);
      Object.assign(r, { file_size: String(size), pages });
    } catch {
      // The file isn't in the folder (yet): shown without a size
    }
  }
}

async function findDocument(id: string) {
  const row = isUuid(id) ? await queryOne<DocumentRow>(`${SELECT} WHERE d.id = $1 AND d.deleted_at IS NULL`, [id]) : null;
  if (!row) throw new AppError("DOCUMENT_NOT_FOUND", "Document not found");
  return row;
}

// ---------------------------------------------------------------- routes: documents

// GET /api/v1/website/documents -> [documents] in the website's order (deleted ones left out)
export const list = route(async ({ locale }) => {
  const rows = await queryRows<DocumentRow>(`${SELECT} WHERE d.deleted_at IS NULL ORDER BY d.sort_order, d.created_at`);
  await fillFileDetails(rows);
  return ok(rows.map((r) => present(r, locale)));
}, content);

// POST /api/v1/website/documents  (multipart: file + the fields as JSON in "data") -> the document, last in the order
export const create = route(async ({ req, user, locale }) => {
  const form = await req.formData();
  let data: unknown;
  try {
    data = JSON.parse(String(form.get("data") ?? "{}"));
  } catch {
    throw Errors.invalidRequest("data must be valid JSON");
  }
  const fields = parseWith(fieldsBody, data);
  const base = fields.titleEn.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "document";
  const keys = new Set((await queryRows<{ key: string }>(`SELECT key FROM website_documents WHERE key LIKE $1`, [`${base}%`])).map((r) => r.key));
  let key = base.length >= 2 ? base : `doc-${base}`;
  for (let n = 2; keys.has(key); n++) key = `${base}-${n}`;
  const file = await saveUpload(form, key);
  const row = await queryOne<{ id: string }>(
    `INSERT INTO website_documents (key, title_en, title_ar, short_en, short_ar, description_en, description_ar, file_name, file_type, file_size, pages,
                                    cover, is_active, sort_order, updated_by, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, (SELECT COALESCE(max(sort_order), 0) + 10 FROM website_documents), $14, $14)
     RETURNING id`,
    [key, fields.titleEn, fields.titleAr, fields.shortEn, fields.shortAr, fields.descriptionEn, fields.descriptionAr, file.name, file.kind, file.size, file.pages, fields.cover, fields.isActive, user.id],
  );
  await audit(req, user.id, { action: "document.create", entityType: "document", entityId: row!.id, summary: fields.titleEn });
  await refreshWebsite(["documents"]);
  return created(present(await findDocument(row!.id), locale));
}, content);

// PATCH /api/v1/website/documents/:id  { titleEn, …, isActive, cover } -> the document
export const update = route<{ id: string }>(async ({ req, params, user, locale }) => {
  const changes = await parseBody(req, updateBody);
  const before = await findDocument(params.id);
  const columns: Record<string, string> = {
    titleEn: "title_en", titleAr: "title_ar", shortEn: "short_en", shortAr: "short_ar", descriptionEn: "description_en",
    descriptionAr: "description_ar", isActive: "is_active", cover: "cover",
  };
  const sets: string[] = [];
  const values: unknown[] = [params.id];
  for (const [field, value] of Object.entries(changes)) {
    if (value === undefined) continue;
    values.push(value);
    sets.push(`${columns[field]} = $${values.length}`);
  }
  if (sets.length) {
    values.push(user.id);
    await queryOne(`UPDATE website_documents SET ${sets.join(", ")}, updated_by = $${values.length} WHERE id = $1`, values);
  }
  const after = present(await findDocument(params.id), locale);
  await audit(req, user.id, {
    action: "document.update",
    entityType: "document",
    entityId: params.id,
    summary: after.titleEn,
    changes: diff(present(before, locale), after, ["titleEn", "titleAr", "shortEn", "shortAr", "descriptionEn", "descriptionAr", "isActive", "cover"]),
  });
  await refreshWebsite(["documents"]);
  return ok(after);
}, content);

// POST /api/v1/website/documents/:id/file  (multipart: file) -> the document with its new file
// Visitors get the new file from now on; the old one stays in the folder.
export const replaceFile = route<{ id: string }>(async ({ req, params, user, locale }) => {
  const doc = await findDocument(params.id);
  const file = await saveUpload(await req.formData(), doc.key);
  await queryOne(
    `UPDATE website_documents SET file_name = $2, file_type = $3, file_size = $4, pages = $5, file_updated_at = now(), updated_by = $6 WHERE id = $1`,
    [params.id, file.name, file.kind, file.size, file.pages, user.id],
  );
  await audit(req, user.id, { action: "document.replaceFile", entityType: "document", entityId: params.id, summary: `${doc.title_en}: ${file.name}`, changes: { file: [doc.file_name, file.name] } });
  await refreshWebsite(["documents"]);
  return ok(present(await findDocument(params.id), locale));
}, content);

// PUT /api/v1/website/documents/order  { ids } -> [documents] in the new order
export const reorder = route(async ({ req, user, locale }) => {
  const { ids } = await parseBody(req, orderBody);
  await withTransaction(async (tx) => {
    for (const [i, id] of ids.entries()) await tx.query(`UPDATE website_documents SET sort_order = $2, updated_by = $3 WHERE id = $1`, [id, (i + 1) * 10, user.id]);
  });
  await audit(req, user.id, { action: "document.reorder", entityType: "document" });
  await refreshWebsite(["documents"]);
  const rows = await queryRows<DocumentRow>(`${SELECT} WHERE d.deleted_at IS NULL ORDER BY d.sort_order, d.created_at`);
  return ok(rows.map((r) => present(r, locale)));
}, content);

// DELETE /api/v1/website/documents/:id -> { deleted: true }  (off the website; its downloads stay with its name)
export const remove = route<{ id: string }>(async ({ req, params, user }) => {
  const doc = await findDocument(params.id);
  await queryOne(`UPDATE website_documents SET deleted_at = now(), is_active = false, updated_by = $2 WHERE id = $1`, [params.id, user.id]);
  await audit(req, user.id, { action: "document.delete", entityType: "document", entityId: params.id, summary: doc.title_en });
  await refreshWebsite(["documents"]);
  return ok({ deleted: true });
}, content);

// ---------------------------------------------------------------- routes: downloads

interface DownloadRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  locale: "en" | "ar";
  created_at: Date;
  document_id: string;
  title_en: string;
  title_ar: string;
  short_en: string;
  short_ar: string;
  account_id: string | null;
}

const DOWNLOAD_SELECT = `SELECT r.id, r.name, r.email, r.phone, r.locale, r.created_at, d.id AS document_id, d.title_en, d.title_ar, d.short_en, d.short_ar,
         COALESCE(r.member_id, (SELECT m.id FROM members m WHERE lower(m.email) = lower(r.email) AND m.status <> 'deleted' LIMIT 1)) AS account_id
  FROM document_requests r JOIN website_documents d ON d.key = r.document_key`;

const presentDownload = (r: DownloadRow, locale: Locale) => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  locale: r.locale,
  at: r.created_at.toISOString(),
  document: { id: r.document_id, short: pick(r.short_en, r.short_ar, locale) || pick(r.title_en, r.title_ar, locale), title: pick(r.title_en, r.title_ar, locale) },
  accountId: r.account_id,
});

// GET /api/v1/website/documents/downloads/:id -> the download and the same person's other downloads (same email)
export const getDownload = route<{ id: string }>(
  async ({ params, locale }) => {
    const row = isUuid(params.id) ? await queryOne<DownloadRow>(`${DOWNLOAD_SELECT} WHERE r.id = $1`, [params.id]) : null;
    if (!row) throw new AppError("DOWNLOAD_NOT_FOUND", "Download not found");
    const others = await queryRows<DownloadRow>(`${DOWNLOAD_SELECT} WHERE lower(r.email) = lower($1) AND r.id <> $2 ORDER BY r.created_at DESC LIMIT 50`, [row.email, row.id]);
    return ok({ ...presentDownload(row, locale), others: others.map((o) => presentDownload(o, locale)) });
  },
  { permission: "members.view" },
);

// GET /api/v1/website/documents/downloads?page&pageSize&search&document&format=csv
//   -> { items, total, page, pageSize }: everyone who downloaded a document, newest first. `account`: their
//   website account (signed in when downloading, or one with the same email).
export const downloads = route(
  async ({ req, user, locale }) => {
    const q = parseQuery(req, downloadsQuery);
    const values: unknown[] = [];
    const where: string[] = [];
    if (q.search) {
      values.push(likePattern(q.search));
      const text = `r.name ILIKE $${values.length} OR r.email ILIKE $${values.length}`;
      // Phone-like searches also match phones on their digits
      const digits = q.search.replace(/\D/g, "");
      if (digits.length >= 3 && /^[\d\s()+-]+$/.test(q.search)) {
        values.push(`%${digits}%`);
        where.push(`(${text} OR regexp_replace(r.phone, '[^0-9]', '', 'g') LIKE $${values.length})`);
      } else where.push(`(${text})`);
    }
    if (q.document) {
      values.push(q.document);
      where.push(`d.id = $${values.length}`);
    }
    const filter = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const sql = `FROM document_requests r JOIN website_documents d ON d.key = r.document_key ${filter}`;
    const select = `${DOWNLOAD_SELECT} ${filter} ORDER BY r.created_at DESC, r.id`;
    const presentRow = (r: DownloadRow) => presentDownload(r, locale);
    if (q.format === "csv") {
      // Every CSV download needs the Export permission
      requirePermission(user, "data.export");
      const rows = await queryRows<DownloadRow>(`${select} LIMIT ${CSV_MAX_ROWS}`, values);
      await audit(req, user.id, { action: "document.exportDownloads", entityType: "document", summary: `${rows.length} rows` });
      return csvResponse(
        `document-downloads-${new Date().toISOString().slice(0, 10)}`,
        ["Date", "Name", "Email", "Phone", "Document", "Website", "Has an account"],
        rows.map((r) => [r.created_at, r.name, r.email, r.phone, r.short_en || r.title_en, r.locale, r.account_id ? "yes" : "no"]),
      );
    }
    const [rows, total] = await Promise.all([
      queryRows<DownloadRow>(`${select} LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}`, values),
      queryOne<{ n: number }>(`SELECT count(*)::int AS n ${sql}`, values),
    ]);
    return ok({ items: rows.map(presentRow), total: total?.n ?? 0, page: q.page, pageSize: q.pageSize });
  },
  { permission: "members.view" },
);
