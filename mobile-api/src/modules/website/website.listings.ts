import { queryOne, queryRows } from "@/lib/db";

// The property listings tam.com.qa shows (edited in the dashboard: Website -> Properties), in
// "Recommended" order, shaped like the website's own list: `id` is the page's address
// (/property/<id>), texts are { en, ar }, optional ones are left out when empty.

interface ListingRow {
  id: string;
  slug: string;
  is_exclusive: boolean;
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
  updated_at: Date;
}

/** { en, ar }, or undefined when both are empty (Arabic falls back to English) */
const both = (en: string, ar: string) => (en || ar ? { en, ar: ar || en } : undefined);

function present(r: ListingRow) {
  const bedsFrom = r.beds_min ?? r.beds_max;
  return {
    id: r.slug,
    types: r.types,
    loc: r.location,
    excl: r.is_exclusive,
    beds: bedsFrom == null ? null : [bedsFrom, r.beds_max ?? bedsFrom],
    units: r.units_count,
    amen: r.amenities,
    name: both(r.name_en, r.name_ar)!,
    sub: both(r.sub_en, r.sub_ar),
    area: both(r.area_en, r.area_ar) ?? { en: "", ar: "" },
    unitLabel: both(r.unit_label_en, r.unit_label_ar),
    size: both(r.size_en, r.size_ar),
    desc: both(r.description_en, r.description_ar) ?? { en: "", ar: "" },
    feats: r.features.map((f) => ({ i: f.icon, en: f.en, ar: f.ar })),
    photos: r.photos.map((p) => ({ src: p.src, thumb: p.thumb ?? p.src })),
    purposes: r.purposes,
    price: { ...(r.rent_from ? { rent: r.rent_from } : {}), ...(r.buy_from ? { buy: Number(r.buy_from) } : {}) },
    priceNote: both(r.price_note_en, r.price_note_ar),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function listPublicListings() {
  const rows = await queryRows<ListingRow>(`SELECT * FROM listings WHERE is_visible ORDER BY sort_order, created_at`);
  return rows.map(present);
}

/** A listing a request can be sent for (on the website now) */
export function findVisibleListing(slug: string) {
  return queryOne<{ id: string; name_en: string }>(`SELECT id, name_en FROM listings WHERE slug = $1 AND is_visible`, [slug]);
}

/** A viewing time from the "Viewing times" drop-down list, when it's turned on */
export function findTimeSlot(code: string) {
  return queryOne<{ code: string; label_en: string; label_ar: string }>(
    `SELECT code, label_en, label_ar FROM list_items WHERE list = 'slot' AND code = $1 AND is_active`,
    [code],
  );
}
