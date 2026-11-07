import { z } from "zod";
import { listCode, type ListKey } from "@/modules/lists/lists";

// What each website section may hold (the prototype's website-forms definitions). The dashboard draws
// its forms from the same rules; the API is the one that decides.

/** English and Arabic text; `required`: both must be filled in */
const bi = (max: number, required = true) => {
  const one = z.string().trim().max(max);
  const pair = z.object({ en: one, ar: one });
  return required ? pair.refine((v) => v.en !== "" && v.ar !== "", "Fill in both languages") : pair;
};
/** A website photo (/img/...) or an uploaded picture's address */
const picture = (required = true) => {
  const v = z.string().trim().max(500).refine((s) => s === "" || /^\/[^\s]*$/.test(s) || /^https?:\/\/[^\s]+$/.test(s), "Use a website photo or an uploaded picture");
  return required ? v.refine((s) => s !== "", "Choose a picture") : v;
};
const https = z.string().trim().max(300).regex(/^https:\/\/[^\s.]+\.[^\s]+$/, "Use a full address starting with https://");
const optionalHttps = z.union([z.literal(""), https]);
/** A link on the website: an anchor (#about), a page (/blog), https://…, mailto: or tel: */
const link = z
  .string()
  .trim()
  .max(300)
  .refine((v) => /^#[a-z0-9-]+$/i.test(v) || /^\/[^\s]*$/.test(v) || /^https:\/\/[^\s.]+\.[^\s]+$/.test(v) || /^(mailto|tel):[^\s]+$/.test(v), "Use #section, /page, https://…, mailto: or tel:");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM");

export const VALUE_ICONS = ["bond", "gem", "grow", "shield", "users", "key", "chart", "home", "design", "mega"] as const;
export const NETWORKS = ["instagram", "tiktok", "snapchat", "facebook", "youtube", "x", "linkedin", "whatsapp"] as const;

const linkRow = z.object({ label: bi(40), href: link, tab: z.boolean(), on: z.boolean() });

export const SECTION_SCHEMAS = {
  general: z
    .object({
      name: bi(60),
      tagline: bi(90),
      logo: picture(),
      logoWhite: picture(),
      heroEyebrow: bi(60),
      heroTitle: bi(90),
      heroLead: bi(240),
      stats: z.array(z.object({ prefix: z.enum(["", "+"]), value: z.number().int().min(0).max(9999999), label: bi(40) })).max(4),
      seoTitle: bi(70),
      seoDesc: bi(200),
      shareImg: picture(),
      defLang: z.enum(["en", "ar"]),
      langSwitch: z.boolean(),
      notifyEmail: z.string().trim().max(120).email("Enter a valid email address"),
      maint: z.boolean(),
      maintMsg: bi(300, false),
    })
    .refine((d) => !d.maint || (d.maintMsg.en !== "" && d.maintMsg.ar !== ""), { message: "Write the maintenance message in both languages", path: ["maintMsg"] }),
  about: z.object({
    eyebrow: bi(40),
    title: bi(80),
    motto: bi(90),
    year: z.number().int().min(1900, "Use a year between 1900 and 2100").max(2100, "Use a year between 1900 and 2100"),
    place: bi(60),
    paragraphs: z.array(z.object({ text: bi(3200) })).min(1, "Add at least one paragraph").max(100),
    values: z.array(z.object({ i: z.enum(VALUE_ICONS), t: bi(40), d: bi(90) })).min(1, "Add at least one value").max(6),
    img: picture(),
  }),
  contact: z
    .object({
      phone: z.string().trim().min(1).max(30).regex(/^\+?[0-9 ()-]+$/, "Use digits, spaces and +"),
      whatsapp: z.string().trim().regex(/^974\d{8}$/, "974 followed by the 8-digit number, no spaces"),
      email: z.string().trim().max(120).email("Enter a valid email address"),
      map: optionalHttps,
      office: bi(80),
      hours: z
        .array(z.object({ d: z.number().int().min(0).max(6), open: z.boolean(), from: z.union([z.literal(""), time]), to: z.union([z.literal(""), time]) }))
        .length(7)
        .refine((h) => h.some((x) => x.open), "Open at least one day")
        .refine((h) => h.every((x) => !x.open || (x.from !== "" && x.to !== "" && x.from < x.to)), "Each open day needs a start before its end"),
      days: bi(60),
      time: bi(140),
    }),
  links: z.object({
    menu: z.array(linkRow).max(14),
    footer: z.array(linkRow).max(14),
    social: z.array(z.object({ net: z.enum(NETWORKS), url: https, on: z.boolean() })).max(8),
    linksPage: https,
  }),
  "companies-head": z.object({ title: bi(80), lead: bi(240, false) }),
  "fields-head": z.object({ eyebrow: bi(40), title: bi(80), lead: bi(260, false) }),
  "partners-head": z.object({ title: bi(80), lead: bi(240, false) }),
  "gallery-head": z.object({ eyebrow: bi(40), title: bi(80), hint: bi(120, false) }),
  "documents-head": z.object({ eyebrow: bi(40), title: bi(80), lead: bi(240, false) }),
} as const;

export type SectionKey = keyof typeof SECTION_SCHEMAS;
export const SECTION_KEYS = Object.keys(SECTION_SCHEMAS) as SectionKey[];

/** General Settings belongs to the site's settings (Super Admin and Admin); the rest is website content */
export const sectionPermission = (key: SectionKey) => (key === "general" ? "settings.manage" : "website.content");

// The list sections' items. Sectors, partner types and albums are codes of the drop-down lists
// (modules/lists), checked when an item is saved (LIST_FIELDS).

export const ITEM_SCHEMAS = {
  companies: z.object({ name: bi(60), sector: listCode, url: optionalHttps, logo: picture(false), desc: bi(320) }),
  fields: z.object({ title: bi(60), desc: bi(1200), tags: bi(120, false) }),
  partners: z.object({ name: bi(60), type: listCode, url: optionalHttps, logo: picture(false) }),
  gallery: z.object({
    media: z.object({ type: z.enum(["photo", "video"]), src: picture(), thumb: picture(false).optional(), url: optionalHttps.optional() }),
    title: bi(90),
    album: listCode,
  }),
} as const;

export type ItemSection = keyof typeof ITEM_SCHEMAS;
/** The item field holding a drop-down list's code: [field, list, what it's called] */
export const LIST_FIELDS: Partial<Record<ItemSection, [string, ListKey, string]>> = {
  companies: ["sector", "sector", "Sector"],
  partners: ["type", "partner", "Partner type"],
  gallery: ["album", "album", "Album"],
};
export const ITEM_SECTIONS = Object.keys(ITEM_SCHEMAS) as ItemSection[];
