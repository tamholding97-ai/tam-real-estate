import type { Locale } from "@/config/constants";
import { db, isUniqueViolation, queryOne, queryRows, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { websiteAsset, websitePage } from "@/lib/website";
import { isUuid } from "@/utils/validation";
import type { CreateListingBody, UpdateListingBody } from "./properties.validation";

// The website's property listings: a card on the Properties page and a property page each. Changes are
// live on the website when saved (the website content editors bring draft and publish).

interface ListingRow {
  id: string;
  slug: string;
  is_visible: boolean;
  is_exclusive: boolean;
  project_id: string | null;
  sort_order: number;
  name_en: string;
  name_ar: string;
  sub_en: string;
  sub_ar: string;
  area_en: string;
  area_ar: string;
  description_en: string;
  description_ar: string;
  location: string;
  types: string[];
  purposes: string[];
  amenities: string[];
  rent_from: number | null;
  buy_from: string | null;
  price_note_en: string;
  price_note_ar: string;
  beds_min: number | null;
  beds_max: number | null;
  units_count: number | null;
  unit_label_en: string;
  unit_label_ar: string;
  size_en: string;
  size_ar: string;
  features: { icon: string; en: string; ar: string }[];
  photos: { src: string; thumb?: string }[];
  viewings: number;
  enquiries: number;
  updated_at: Date;
}

const pick = (en: string, ar: string, locale: Locale) => (locale === "ar" ? ar || en : en);

const presentListing = (r: ListingRow, locale: Locale) => ({
  id: r.id,
  slug: r.slug,
  name: pick(r.name_en, r.name_ar, locale),
  area: pick(r.area_en, r.area_ar, locale),
  /** The property page on the website */
  url: websitePage(`/property/${r.slug}`),
  isVisible: r.is_visible,
  isExclusive: r.is_exclusive,
  projectId: r.project_id,
  sortOrder: r.sort_order,
  nameEn: r.name_en,
  nameAr: r.name_ar,
  subEn: r.sub_en,
  subAr: r.sub_ar,
  areaEn: r.area_en,
  areaAr: r.area_ar,
  descriptionEn: r.description_en,
  descriptionAr: r.description_ar,
  location: r.location,
  types: r.types,
  purposes: r.purposes,
  amenities: r.amenities,
  rentFrom: r.rent_from,
  buyFrom: r.buy_from == null ? null : Number(r.buy_from),
  priceNoteEn: r.price_note_en,
  priceNoteAr: r.price_note_ar,
  bedsMin: r.beds_min,
  bedsMax: r.beds_max,
  unitsCount: r.units_count,
  unitLabelEn: r.unit_label_en,
  unitLabelAr: r.unit_label_ar,
  sizeEn: r.size_en,
  sizeAr: r.size_ar,
  features: r.features,
  /** As saved, plus `preview` / `previewThumb`: addresses the dashboard can open */
  photos: r.photos.map((p) => ({ ...p, preview: websiteAsset(p.src), previewThumb: websiteAsset(p.thumb ?? p.src) })),
  requests: { viewings: r.viewings, enquiries: r.enquiries },
  updatedAt: r.updated_at.toISOString(),
});

const SELECT = `
  SELECT l.*,
         (SELECT count(*)::int FROM property_requests pr WHERE pr.listing_id = l.id AND pr.kind = 'viewing') AS viewings,
         (SELECT count(*)::int FROM property_requests pr WHERE pr.listing_id = l.id AND pr.kind = 'enquiry') AS enquiries
  FROM listings l`;

export async function getListings(locale: Locale) {
  const [rows, projects] = await Promise.all([
    queryRows<ListingRow>(`${SELECT} ORDER BY l.sort_order, l.created_at`),
    projectOptions(locale),
  ]);
  return { items: rows.map((r) => presentListing(r, locale)), projects };
}

/** For "Linked project" */
async function projectOptions(locale: Locale) {
  const rows = await queryRows<{ id: string; code: string; name_en: string; name_ar: string }>(`SELECT id, code, name_en, name_ar FROM projects ORDER BY sort_order, name_en`);
  return rows.map((p) => ({ id: p.id, code: p.code, name: pick(p.name_en, p.name_ar, locale) }));
}

async function findListing(id: string) {
  const row = isUuid(id) ? await queryOne<ListingRow>(`${SELECT} WHERE l.id = $1`, [id]) : null;
  if (!row) throw new AppError("LISTING_NOT_FOUND", "Property not found");
  return row;
}

export async function getListing(id: string, locale: Locale) {
  const [row, projects] = await Promise.all([findListing(id), projectOptions(locale)]);
  return { ...presentListing(row, locale), projects };
}

/** A new listing: hidden, last in "Recommended", the rest is filled on its page. */
export async function addListing(input: CreateListingBody, userId: string, locale: Locale) {
  try {
    const row = await queryOne<{ id: string }>(
      `INSERT INTO listings (slug, name_en, name_ar, location, types, purposes, created_by, updated_by, sort_order)
       VALUES ($1, $2, $3, 'doha', '{apartment}', '{rent}', $4, $4, (SELECT COALESCE(max(sort_order), 0) + 10 FROM listings))
       RETURNING id`,
      [input.slug, input.nameEn, input.nameAr, userId],
    );
    return presentListing(await findListing(row!.id), locale);
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("LISTING_SLUG_EXISTS", "Another property already uses this web address");
    throw error;
  }
}

// Body field -> column (JSON columns are sent as JSON)
const COLUMNS: Record<keyof UpdateListingBody, string> = {
  isVisible: "is_visible",
  isExclusive: "is_exclusive",
  projectId: "project_id",
  nameEn: "name_en",
  nameAr: "name_ar",
  subEn: "sub_en",
  subAr: "sub_ar",
  areaEn: "area_en",
  areaAr: "area_ar",
  descriptionEn: "description_en",
  descriptionAr: "description_ar",
  location: "location",
  types: "types",
  purposes: "purposes",
  amenities: "amenities",
  rentFrom: "rent_from",
  buyFrom: "buy_from",
  priceNoteEn: "price_note_en",
  priceNoteAr: "price_note_ar",
  bedsMin: "beds_min",
  bedsMax: "beds_max",
  unitsCount: "units_count",
  unitLabelEn: "unit_label_en",
  unitLabelAr: "unit_label_ar",
  sizeEn: "size_en",
  sizeAr: "size_ar",
  features: "features",
  photos: "photos",
};
const JSON_FIELDS = new Set(["features", "photos"]);

export async function editListing(id: string, changes: UpdateListingBody, userId: string, locale: Locale) {
  const before = await findListing(id);
  const bedsMin = changes.bedsMin === undefined ? before.beds_min : changes.bedsMin;
  const bedsMax = changes.bedsMax === undefined ? before.beds_max : changes.bedsMax;
  if (bedsMin != null && bedsMax != null && bedsMax < bedsMin) {
    throw new AppError("VALIDATION_ERROR", "Bedrooms to can't be less than bedrooms from");
  }
  if (changes.projectId && !(await queryOne(`SELECT 1 FROM projects WHERE id = $1`, [changes.projectId]))) {
    throw new AppError("PROJECT_NOT_FOUND", "Project not found");
  }
  const sets: string[] = [];
  const values: unknown[] = [id];
  for (const [field, value] of Object.entries(changes) as [keyof UpdateListingBody, unknown][]) {
    if (value === undefined) continue;
    values.push(JSON_FIELDS.has(field) ? JSON.stringify(value) : value);
    sets.push(`${COLUMNS[field]} = $${values.length}`);
  }
  values.push(userId);
  sets.push(`updated_by = $${values.length}`);
  await withTransaction(async (tx) => {
    await tx.query(`UPDATE listings SET ${sets.join(", ")} WHERE id = $1`, values);
    // Uploaded photos taken off the listing are marked removed (kept), so they don't count towards its limit
    if (changes.photos) {
      await tx.query(
        `UPDATE attachments a SET status = 'removed', removed_at = now(), removed_by = $3
         WHERE a.owner_type = 'listing' AND a.owner_id = $1 AND a.status = 'active'
           AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements($2::jsonb) p WHERE strpos(p->>'src', a.storage_key) > 0)`,
        [id, JSON.stringify(changes.photos), userId],
      );
    }
  });
  return { before: presentListing(before, locale), after: presentListing(await findListing(id), locale) };
}

/** Deleted for good; its requests stay (they keep the name and address they were sent with). */
export async function removeListing(id: string) {
  const listing = await findListing(id);
  await db.query(`DELETE FROM listings WHERE id = $1`, [id]);
  return { id, name: listing.name_en, deleted: true };
}

/** "Recommended" order on the website (the ids in the new order). */
export async function reorderListings(ids: string[], locale: Locale) {
  await withTransaction(async (tx) => {
    for (const [i, id] of ids.entries()) await tx.query(`UPDATE listings SET sort_order = $2 WHERE id = $1`, [id, (i + 1) * 10]);
  });
  return getListings(locale);
}
