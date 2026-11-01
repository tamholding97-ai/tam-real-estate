import type { Queryable } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";

// Adding uploaded pictures to the Saved Gallery (the `media` table). Kept apart from ./media so the
// attachments module can use it when a picture is uploaded for a listing, an article or a section.

interface StoredPicture {
  id: string;
  original_name: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  variants: Record<string, { key: string }>;
}

/** An uploaded picture's addresses by size, and the one places keep (the largest) */
export function pictureAddresses(row: StoredPicture) {
  const urls: Record<string, string> = {};
  for (const name of ["small", "medium", "large"]) if (row.variants[name]) urls[name] = mediaUrl(row.variants[name].key);
  return { urls, src: urls.large ?? urls.medium ?? urls.small };
}

/** "lusail-tower_02.jpg" -> "lusail tower 02", the description to start from */
export const nameFromFile = (file: string) => file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 140);

/** Adds an uploaded picture to the Saved Gallery (once: the same address isn't added twice) */
export async function addToLibrary(row: StoredPicture, userId: string, tx: Queryable) {
  const { urls, src } = pictureAddresses(row);
  await tx.query(
    `INSERT INTO media (type, origin, src, urls, file_name, alt_en, size_bytes, width, height, attachment_id, created_by, updated_by)
     VALUES ('photo', 'upload', $1, $2, $3, $4, $5, $6, $7, $8, $9, $9)
     ON CONFLICT (src) WHERE type = 'photo' AND deleted_at IS NULL DO NOTHING`,
    [src, JSON.stringify(urls), row.original_name, nameFromFile(row.original_name), row.size_bytes, row.width, row.height, row.id, userId],
  );
}

/** The video links the Saved Gallery takes (the same rule as a gallery item's video) */
export const VIDEO_LINK = /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//;

/** A gallery item showing a video link not in the Saved Gallery yet adds it there, titled like the item */
export async function keepVideo(data: Record<string, unknown>, userId: string, q: Queryable) {
  const media = data.media as { type?: string; url?: string; src?: string } | undefined;
  const title = data.title as { en?: string; ar?: string } | undefined;
  if (media?.type !== "video" || !media.url || !VIDEO_LINK.test(media.url)) return;
  await q.query(
    `INSERT INTO media (type, origin, url, src, alt_en, alt_ar, created_by, updated_by) VALUES ('video', 'link', $1, $2, $3, $4, $5, $5)
     ON CONFLICT (url) WHERE type = 'video' AND deleted_at IS NULL DO NOTHING`,
    [media.url, media.src ?? "", (title?.en ?? "").slice(0, 140), (title?.ar ?? "").slice(0, 140), userId],
  );
}
