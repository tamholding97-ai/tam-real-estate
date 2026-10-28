import { z } from "zod";
import { optionalQuery, queryWithDefault } from "@/utils/validation";

export const PROJECT_KINDS = ["mixed", "residential", "managed"] as const;
export const MIX_KINDS = ["villas", "apartments", "retail"] as const;
export const UNIT_TYPES = ["apartment", "villa", "retail", "fnb", "clinic", "sports", "drivethru", "office"] as const;
export const UNIT_STATUSES = ["available", "leased", "reserved", "managed", "sold"] as const;

const text = (max: number) => z.string().trim().max(max);
const name = z.string().trim().min(1).max(120);
/** A whole number, or empty (null) */
const optionalInt = (max: number) => z.number().int().min(0).max(max).nullable();

// ---------------------------------------------------------------- projects

export const projectBody = z.object({
  nameEn: name,
  nameAr: name,
  locationEn: text(120),
  locationAr: text(120),
  kind: z.enum(PROJECT_KINDS),
  mix: z
    .array(z.object({ kind: z.enum(MIX_KINDS), total: z.number().int().min(0).max(100000), occupied: z.number().int().min(0).max(100000) }))
    .max(MIX_KINDS.length)
    .refine((list) => new Set(list.map((m) => m.kind)).size === list.length, "Each kind once")
    .refine((list) => list.every((m) => m.occupied <= m.total), "Occupied can't be more than the total"),
});
export const updateProjectBody = projectBody.partial().refine((v) => Object.keys(v).length > 0, "Nothing to update");

// ---------------------------------------------------------------- units

export const unitsQuery = z.object({
  projectId: optionalQuery(z.string().uuid()),
  status: optionalQuery(z.enum(UNIT_STATUSES)),
  type: optionalQuery(z.enum(UNIT_TYPES)),
  search: optionalQuery(z.string().trim().max(60)),
  sortBy: queryWithDefault(z.enum(["code", "project", "size", "rent", "status", "updatedAt"]), "code"),
  sortDir: queryWithDefault(z.enum(["asc", "desc"]), "asc"),
  page: queryWithDefault(z.coerce.number().int().min(1), 1),
  pageSize: queryWithDefault(z.coerce.number().int().min(1).max(100), 20),
});

export const unitBody = z.object({
  projectId: z.string().uuid(),
  code: z.string().trim().min(1).max(40),
  type: z.enum(UNIT_TYPES),
  bedrooms: z.number().int().min(0).max(20).nullable().default(null),
  sizeSqm: z.number().positive().max(1_000_000).nullable().default(null),
  rentMonthly: optionalInt(10_000_000).default(null),
  salePrice: optionalInt(10_000_000_000).default(null),
  status: z.enum(UNIT_STATUSES).default("available"),
  notes: text(1000).default(""),
});
export const updateUnitBody = unitBody.partial().refine((v) => Object.keys(v).length > 0, "Nothing to update");

export type UnitsQuery = z.infer<typeof unitsQuery>;
export type ProjectBody = z.infer<typeof projectBody>;
export type UpdateProjectBody = z.infer<typeof updateProjectBody>;
export type UnitBody = z.infer<typeof unitBody>;
export type UpdateUnitBody = z.infer<typeof updateUnitBody>;

// ---------------------------------------------------------------- website listings

// The website's search lists (its Drop-down lists editor comes with the website content editors)
export const LOCATIONS = ["doha", "lusail", "wakra", "ummsalal", "shamal", "khor", "daayen"] as const;
export const PROPERTY_TYPES = ["apartment", "villa", "compound", "commercial"] as const;
export const AMENITIES = ["pool", "gym", "parking", "security", "play", "sports", "retail"] as const;
// The icons the property page can show next to a highlight
export const FEATURE_ICONS = ["bed", "wave", "ball", "bag", "car", "shield", "bldg", "ruler", "height", "layers", "fan", "users", "pin", "key", "phone"] as const;

const uniqueList = <T extends readonly [string, ...string[]]>(values: T) =>
  z.array(z.enum(values)).max(values.length).transform((list) => [...new Set(list)]);

// A photo: the website's own (/img/x.webp) or an uploaded picture (an http(s) address)
const photoSrc = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^\/img\/[a-z0-9_-]+\.(webp|jpg|png)$/.test(v) || /^https?:\/\/\S+$/.test(v), "A photo address");

export const listingBody = z.object({
  isVisible: z.boolean(),
  isExclusive: z.boolean(),
  projectId: z.string().uuid().nullable(),
  nameEn: name,
  nameAr: name,
  subEn: text(120),
  subAr: text(120),
  areaEn: text(120),
  areaAr: text(120),
  descriptionEn: text(4000),
  descriptionAr: text(4000),
  location: z.enum(LOCATIONS),
  types: uniqueList(PROPERTY_TYPES).refine((list) => list.length > 0, "At least one type"),
  purposes: uniqueList(["rent", "buy"] as const).refine((list) => list.length > 0, "Rent, buy or both"),
  amenities: uniqueList(AMENITIES),
  rentFrom: z.number().int().positive().max(10_000_000).nullable(),
  buyFrom: z.number().int().positive().max(10_000_000_000).nullable(),
  priceNoteEn: text(120),
  priceNoteAr: text(120),
  bedsMin: z.number().int().min(0).max(20).nullable(),
  bedsMax: z.number().int().min(0).max(20).nullable(),
  unitsCount: z.number().int().min(0).max(100000).nullable(),
  unitLabelEn: text(60),
  unitLabelAr: text(60),
  sizeEn: text(60),
  sizeAr: text(60),
  features: z.array(z.object({ icon: z.enum(FEATURE_ICONS), en: text(300).min(1), ar: text(300).min(1) })).max(20),
  photos: z.array(z.object({ src: photoSrc, thumb: photoSrc.optional() })).max(30),
});

const bedsInOrder = (v: { bedsMin?: number | null; bedsMax?: number | null }) => v.bedsMin == null || v.bedsMax == null || v.bedsMax >= v.bedsMin;

// A new listing starts hidden with only its name and address; the rest is filled on its page
export const createListingBody = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{0,59}$/, "Lowercase letters, numbers and dashes"),
  nameEn: name,
  nameAr: name,
});
export const updateListingBody = listingBody
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update")
  .refine(bedsInOrder, { message: "Bedrooms to can't be less than bedrooms from", path: ["bedsMax"] });
export const reorderListingsBody = z.object({ ids: z.array(z.string().uuid()).min(1).max(500) });

export type CreateListingBody = z.infer<typeof createListingBody>;
export type UpdateListingBody = z.infer<typeof updateListingBody>;
