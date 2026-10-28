// The website's fixed parts, from the 16th draft: photos, blog articles, documents, search options.

/** Photos in public/img (the draft's IMG list); `<key>_t` is a smaller copy for cards */
export const IMG = {
  hero: "/img/hero.webp",
  promenade: "/img/promenade.webp",
  cafes: "/img/cafes.webp",
  retail: "/img/retail.webp",
  family: "/img/family.webp",
  wellness: "/img/wellness.webp",
  sports: "/img/sports.webp",
  about: "/img/about.webp",
  services: "/img/services.webp",
  cover: "/img/cover.webp",
  living: "/img/living.webp",
  int1: "/img/int1.webp",
  int2: "/img/int2.webp",
  crystal: "/img/crystal.webp",
  promenade_t: "/img/promenade_t.webp",
  cafes_t: "/img/cafes_t.webp",
  retail_t: "/img/retail_t.webp",
  family_t: "/img/family_t.webp",
  wellness_t: "/img/wellness_t.webp",
  sports_t: "/img/sports_t.webp",
  living_t: "/img/living_t.webp",
  int1_t: "/img/int1_t.webp",
  int2_t: "/img/int2_t.webp",
  crystal_t: "/img/crystal_t.webp",
  cover_t: "/img/cover_t.webp",
  logo: "/img/logo.webp",
  white: "/img/logo-white.webp",
  saynd: "/img/saynd.webp",
};

/** The card-sized copy of a photo when there is one */
export const thumb = (key) => IMG[`${key}_t`] ?? IMG[key];

/** Blog articles: the address, the texts' key (b1…) and the photo */
export const POSTS = [
  { slug: "al-wukair-walk", key: "b1", img: "promenade" },
  { slug: "property-management", key: "b2", img: "retail" },
  { slug: "marketing-properties", key: "b3", img: "cafes" },
];
export const findPost = (slug) => POSTS.findIndex((p) => p.slug === slug);

/**
 * Company Profile documents. `key` is the document's key in the Website API (website_documents),
 * `t` its texts' key (d1…).
 */
export const DOCS = [
  { key: "company-profile", t: "d1", type: "PDF", size: "11.8 MB", pages: 14, cover: "cover" },
  { key: "property-catalogue-2026", t: "d2", type: "TXT", size: "0.1 KB" },
];
export const findDoc = (key) => DOCS.find((d) => d.key === key) ?? null;
/** "PDF · 11.8 MB · 14 pages" (M: the language's texts) */
export const sizeLabel = (M, d) => `${d.type} · ${d.size}${d.pages ? ` · ${d.pages} ${M("pages")}` : ""}`;

/** Property search */
export const LOCS = ["doha", "lusail", "wakra", "ummsalal", "shamal", "khor", "daayen"];
export const PTYPES = ["apartment", "villa", "compound", "commercial"];
export const AMEN = ["pool", "gym", "parking", "security", "play", "sports", "retail"];
export const PRICE_STEPS = {
  rent: [5000, 7500, 10000, 15000, 20000, 30000, 50000],
  buy: [500000, 1000000, 1500000, 2000000, 3000000, 5000000, 10000000],
};
export const TYPE_IC = { all: "i-grid", apartment: "i-bldg", villa: "i-home", compound: "i-amen", commercial: "i-bag" };
export const AMEN_IC = { pool: "i-wave", gym: "i-gym", parking: "i-park", security: "i-shield", play: "i-amen", sports: "i-ball", retail: "i-bag" };
export const FEAT_IC = {
  bed: "i-bed", wave: "i-wave", ball: "i-ball", bag: "i-bag", car: "i-car", shield: "i-shield", bldg: "i-bldg", ruler: "i-ruler",
  height: "i-height", layers: "i-layers", fan: "i-fan", users: "i-users", pin: "i-pin", key: "i-key", phone: "i-phone",
};
/** The properties page's banner photo per listing type */
export const BANNER = { all: "promenade", rent: "living", buy: "crystal" };

/** Contact details shown across the site */
export const PHONE = "+974 3133 3472";
export const PHONE_TEL = "+97431333472";
export const EMAIL = "info@tam.com.qa";
export const WHATSAPP = "97431333472";
export const LINKS_PAGE = "https://tam.com.qa/links/";
export const SOCIAL = [
  { href: "https://www.instagram.com/tamreastate", icon: "b-ig", cls: "soc--ig", name: "Instagram" },
  { href: "https://www.tiktok.com/@tam_real_estate", icon: "b-tt", cls: "soc--tt", name: "TikTok" },
  { href: "https://www.snapchat.com/add/tam_realestate", icon: "b-sc", cls: "soc--sc", name: "Snapchat" },
  { href: "https://www.facebook.com/share/1d8BzzW4qn/", icon: "b-fb", cls: "soc--fb", name: "Facebook" },
  { href: "https://youtube.com/@tamrealestate-r7x", icon: "b-yt", cls: "soc--yt", name: "YouTube" },
];

/** A WhatsApp chat with TAM, with a first message filled in */
export const waUrl = (text) => `https://wa.me/${WHATSAPP}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
