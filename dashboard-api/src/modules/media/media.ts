import { randomUUID } from "node:crypto";
import { z } from "zod";
import { audit, diff } from "@/lib/audit";
import { queryOne, queryRows, withTransaction, type Queryable } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { created, ok } from "@/lib/response";
import { refreshWebsite, websiteAsset } from "@/lib/website";
import { parseBody, route } from "@/middleware/route";
import { uploadPictureFor } from "@/modules/attachments/attachments.service";
import { markRemoved } from "@/modules/attachments/attachments.repository";
import { isUuid } from "@/utils/validation";
import { nameFromFile, pictureAddresses, VIDEO_LINK } from "./library";
import { presentStamp, stampSql, type StampRow } from "@/lib/stamp";
import { replaceAddresses, usageIndex, usesOf, type Use } from "./usage";

// The Saved Gallery (the prototype's media library): the website's own photos, every picture uploaded in
// the dashboard, and video links, with where each one is used. A photo can be replaced (every place
// showing it gets the new one); an uploaded photo or a video can be deleted once nothing uses it. The
// Company Profiles documents are listed too, as files (they're edited on their own page).

const content = { permission: "website.content" };

interface MediaRow extends StampRow {
  id: string;
  type: "photo" | "video";
  origin: "site" | "upload" | "link";
  src: string;
  urls: Record<string, string>;
  url: string;
  file_name: string;
  alt_en: string;
  alt_ar: string;
  logo: string;
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  attachment_id: string | null;
  created_at: Date;
  updated_at: Date;
  added_by_name: string | null;
}

const SELECT = `SELECT m.*, u.name AS added_by_name, ${stampSql("m")} FROM media m LEFT JOIN users u ON u.id = m.created_by`;

/** Every address a photo can be kept under (its sizes); a video's link */
const addressesOf = (m: Pick<MediaRow, "type" | "src" | "urls" | "url">) => (m.type === "video" ? [m.url] : [m.src, ...Object.values(m.urls)]);

const present = (m: MediaRow, uses: Use[]) => ({
  id: m.id,
  type: m.type,
  origin: m.origin,
  /** A photo's address (what places keep); a video's cover picture ('' = none) */
  src: m.src,
  /** The small copy, for lists */
  thumb: m.type === "photo" ? (m.urls.small ?? m.src) : m.src,
  preview: m.src ? websiteAsset(m.src) : null,
  previewThumb: m.src ? websiteAsset((m.type === "photo" && m.urls.small) || m.src) : null,
  url: m.url,
  fileName: m.file_name,
  altEn: m.alt_en,
  altAr: m.alt_ar,
  logo: m.logo,
  sizeBytes: m.size_bytes,
  width: m.width,
  height: m.height,
  addedAt: m.created_at.toISOString(),
  addedBy: m.added_by_name,
  ...presentStamp(m),
  updatedAt: m.updated_at.toISOString(),
  used: uses.length,
  uses,
});

async function findMedia(id: string, q: Queryable | undefined = undefined) {
  const row = isUuid(id) ? await queryOne<MediaRow>(`${SELECT} WHERE m.id = $1 AND m.deleted_at IS NULL`, [id], q) : null;
  if (!row) throw new AppError("MEDIA_NOT_FOUND", "This photo or video isn't in the Saved Gallery anymore");
  return row;
}
const presentOne = async (id: string) => {
  const row = await findMedia(id);
  return present(row, usesOf(await usageIndex(), addressesOf(row)));
};

/** A video's cover: '' or one of the gallery's photos -> its address and small copy */
async function posterOf(src: string, q?: Queryable) {
  if (!src) return { src: "", thumb: "" };
  const photo = await queryOne<{ src: string; urls: Record<string, string> }>(
    `SELECT src, urls FROM media WHERE type = 'photo' AND deleted_at IS NULL AND $1 IN (src, urls->>'small', urls->>'medium', urls->>'large')`,
    [src],
    q,
  );
  if (!photo) throw new AppError("MEDIA_POSTER_NOT_FOUND", "Choose the cover picture from the Saved Gallery");
  return { src: photo.src, thumb: photo.urls.small ?? photo.src };
}

// ---------------------------------------------------------------- routes

// GET /api/v1/website/media -> [photos and videos, newest first, with where each is used; then the documents as files]
export const list = route(async () => {
  const [rows, docs, index] = await Promise.all([
    queryRows<MediaRow>(`${SELECT} WHERE m.deleted_at IS NULL ORDER BY m.created_at DESC`),
    queryRows<{ id: string; title_en: string; title_ar: string; file_name: string; file_type: string; file_size: string; file_updated_at: Date }>(
      `SELECT id, title_en, title_ar, file_name, file_type, file_size, file_updated_at FROM website_documents WHERE deleted_at IS NULL ORDER BY sort_order`,
    ),
    usageIndex(),
  ]);
  return ok([
    ...rows.map((m) => present(m, usesOf(index, addressesOf(m)))),
    ...docs.map((d) => ({
      id: `doc:${d.id}`,
      type: "file" as const,
      origin: "document" as const,
      documentId: d.id,
      altEn: d.title_en,
      altAr: d.title_ar,
      fileName: d.file_name,
      fileType: d.file_type,
      sizeBytes: Number(d.file_size) || null,
      addedAt: d.file_updated_at.toISOString(),
    })),
  ]);
}, content);

// GET /api/v1/website/media/:id -> the photo or video, with where it's used
export const get = route<{ id: string }>(async ({ params }) => ok(await presentOne(params.id)), content);

// POST /api/v1/website/media  (multipart: file) -> the new photo (resized to WebP like every upload)
export const upload = route(async ({ req, user }) => {
  const form = await req.formData();
  const id = randomUUID();
  await uploadPictureFor(form.get("file"), "media", id, "file", user.id, async (tx, file) => {
    const { urls, src } = pictureAddresses(file);
    await tx.query(
      `INSERT INTO media (id, type, origin, src, urls, file_name, alt_en, size_bytes, width, height, attachment_id, created_by, updated_by)
       VALUES ($1, 'photo', 'upload', $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)`,
      [id, src, JSON.stringify(urls), file.original_name, nameFromFile(file.original_name), file.size_bytes, file.width, file.height, file.id, user.id],
    );
  });
  const after = await presentOne(id);
  await audit(req, user.id, { action: "media.upload", entityType: "media", entityId: id, summary: after.fileName });
  return created(after);
}, content);

const text = (max: number) => z.string().trim().max(max);
const videoBody = z.object({
  url: z.string().trim().max(300).regex(VIDEO_LINK, "Use a YouTube or Vimeo link"),
  altEn: text(140).min(1, "Enter the title in English"),
  altAr: text(140).min(1, "Enter the title in Arabic"),
  poster: text(500).default(""),
});

async function videoLinkFree(url: string, except: string | null, q?: Queryable) {
  const taken = await queryOne(`SELECT 1 FROM media WHERE type = 'video' AND url = $1 AND deleted_at IS NULL AND id IS DISTINCT FROM $2`, [url, except], q);
  if (taken) throw new AppError("MEDIA_VIDEO_EXISTS", "This video is already in the Saved Gallery");
}

// POST /api/v1/website/media/video  { url, altEn, altAr, poster? } -> the new video link
export const addVideo = route(async ({ req, user }) => {
  const body = await parseBody(req, videoBody);
  await videoLinkFree(body.url, null);
  const poster = await posterOf(body.poster);
  const row = await queryOne<{ id: string }>(
    `INSERT INTO media (type, origin, url, src, alt_en, alt_ar, created_by, updated_by) VALUES ('video', 'link', $1, $2, $3, $4, $5, $5) RETURNING id`,
    [body.url, poster.src, body.altEn, body.altAr, user.id],
  );
  await audit(req, user.id, { action: "media.addVideo", entityType: "media", entityId: row!.id, summary: body.altEn });
  return created(await presentOne(row!.id));
}, content);

const updateBody = z.object({
  altEn: text(140),
  altAr: text(140),
  // A video's
  url: videoBody.shape.url,
  poster: text(500),
}).partial();

// PATCH /api/v1/website/media/:id  { altEn, altAr } (a photo) or { altEn, altAr, url, poster } (a video)
// A video's new link and cover go to the gallery items showing it.
export const update = route<{ id: string }>(async ({ req, params, user }) => {
  const changes = await parseBody(req, updateBody);
  const before = await findMedia(params.id);
  if (before.type === "photo" && (changes.url !== undefined || changes.poster !== undefined)) {
    throw new AppError("VALIDATION_ERROR", "A photo has no link or cover");
  }
  if (before.type === "video" && (changes.altEn === "" || changes.altAr === "")) {
    throw new AppError("VALIDATION_ERROR", "Enter the video's title in English and Arabic");
  }
  const tags = await withTransaction(async (tx) => {
    const url = changes.url ?? before.url;
    if (before.type === "video" && url !== before.url) await videoLinkFree(url, before.id, tx);
    const poster = before.type === "video" && changes.poster !== undefined ? await posterOf(changes.poster, tx) : null;
    await tx.query(
      `UPDATE media SET alt_en = $2, alt_ar = $3, url = $4, src = $5, updated_by = $6 WHERE id = $1`,
      [before.id, changes.altEn ?? before.alt_en, changes.altAr ?? before.alt_ar, url, poster ? poster.src : before.src, user.id],
    );
    if (before.type !== "video") return new Set<string>();
    const tags = await replaceAddresses(new Map([[before.url, url]]), tx);
    if (poster && poster.src !== before.src) {
      // The gallery items showing this video get its new cover
      const res = await tx.query(
        `UPDATE site_items SET data = jsonb_set(jsonb_set(data, '{media,src}', to_jsonb($2::text)), '{media,thumb}', to_jsonb($3::text))
         WHERE section = 'gallery' AND data->'media'->>'type' = 'video' AND data->'media'->>'url' = $1`,
        [url, poster.src, poster.thumb],
      );
      if (res.rowCount) tags.add("site");
    }
    return tags;
  });
  const after = await presentOne(params.id);
  await audit(req, user.id, {
    action: "media.update",
    entityType: "media",
    entityId: params.id,
    summary: after.altEn || after.fileName,
    changes: diff({ altEn: before.alt_en, altAr: before.alt_ar, url: before.url, poster: before.src }, { altEn: after.altEn, altAr: after.altAr, url: after.url, poster: after.src }, [
      "altEn",
      "altAr",
      "url",
      "poster",
    ]),
  });
  if (tags.size) await refreshWebsite([...tags]);
  return ok(after);
}, content);

// POST /api/v1/website/media/:id/file  (multipart: file) -> the photo with its new picture. Every place
// showing the old one (in any of its sizes) shows the new one; the old file is kept.
export const replace = route<{ id: string }>(async ({ req, params, user }) => {
  const before = await findMedia(params.id);
  if (before.type !== "photo") throw new AppError("VALIDATION_ERROR", "Only a photo's picture can be replaced");
  const form = await req.formData();
  const tags = await uploadPictureFor(form.get("file"), "media", before.id, "file", user.id, async (tx, file) => {
    const { urls, src } = pictureAddresses(file);
    // Each old size goes to the same size of the new picture (or its largest)
    const map = new Map<string, string>([[before.src, src]]);
    for (const [size, old] of Object.entries(before.urls)) map.set(old, urls[size] ?? src);
    const tags = await replaceAddresses(map, tx);
    await tx.query(
      `UPDATE media SET origin = 'upload', src = $2, urls = $3, file_name = $4, size_bytes = $5, width = $6, height = $7, attachment_id = $8, updated_by = $9 WHERE id = $1`,
      [before.id, src, JSON.stringify(urls), file.original_name, file.size_bytes, file.width, file.height, file.id, user.id],
    );
    return tags;
  });
  const after = await presentOne(params.id);
  await audit(req, user.id, {
    action: "media.replace",
    entityType: "media",
    entityId: params.id,
    summary: after.altEn || after.fileName,
    changes: { file: [before.file_name, after.fileName] },
  });
  if (tags.size) await refreshWebsite([...tags]);
  return ok(after);
}, content);

// DELETE /api/v1/website/media/:id -> { deleted: true }  (an uploaded photo or a video, once nothing uses it)
export const remove = route<{ id: string }>(async ({ req, params, user }) => {
  const m = await findMedia(params.id);
  if (m.origin === "site") throw new AppError("MEDIA_SITE_PHOTO", "This photo is one of the website's own files, so it can't be deleted. Replace it instead.");
  if (usesOf(await usageIndex(), addressesOf(m)).length) {
    throw new AppError("MEDIA_IN_USE", "This is still used on the website. Take it off those places first.");
  }
  await withTransaction(async (tx) => {
    await tx.query(`UPDATE media SET deleted_at = now(), updated_by = $2 WHERE id = $1`, [m.id, user.id]);
    if (m.attachment_id) await markRemoved(m.attachment_id, user.id, tx);
  });
  await audit(req, user.id, { action: "media.delete", entityType: "media", entityId: m.id, summary: m.alt_en || m.file_name });
  return ok({ deleted: true });
}, content);
