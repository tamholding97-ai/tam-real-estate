import { AMEN, DOCS, IMG, LINKS_PAGE, LOCS, PHONE, POSTS, PTYPES, SOCIAL, WHATSAPP, EMAIL } from "@/content/site";

// The dashboard's content (lib/content: sections, list items, articles, drop-down lists, documents) laid
// over the website's own texts and details. Without it (the API not reached yet) the website shows its
// built-in copy. Works on the server and in the browser.

const pick = (o, lang) => (o ? (o[lang] || o.en || "").trim() : "");
const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// The social networks' icons in the sprite (the others use the link icon)
const NET_ICON = { instagram: ["b-ig", "soc--ig"], tiktok: ["b-tt", "soc--tt"], snapchat: ["b-sc", "soc--sc"], facebook: ["b-fb", "soc--fb"], youtube: ["b-yt", "soc--yt"], whatsapp: ["b-wa", "soc--wa"] };
const NET_NAME = { instagram: "Instagram", tiktok: "TikTok", snapchat: "Snapchat", facebook: "Facebook", youtube: "YouTube", x: "X", linkedin: "LinkedIn", whatsapp: "WhatsApp" };

/** The texts the dashboard edits, by the website's text keys, for one language */
export function textOverrides(content, lang) {
  if (!content) return {};
  const s = content.sections ?? {};
  const out = {};
  const put = (key, value) => {
    if (value) out[key] = value;
  };
  const g = s.general ?? {};
  put("ld.name", pick(g.name, lang));
  put("ft.tagline", pick(g.tagline, lang));
  put("hero.eyebrow", pick(g.heroEyebrow, lang));
  put("hero.title", escape(pick(g.heroTitle, lang)));
  put("hero.lead", pick(g.heroLead, lang));
  const a = s.about ?? {};
  for (const k of ["eyebrow", "title", "motto"]) put(`about.${k}`, pick(a[k], lang));
  put("est.place", pick(a.place, lang));
  const c = s.contact ?? {};
  put("ct.officeV", pick(c.office, lang));
  put("ct.hoursV", [pick(c.days, lang), pick(c.time, lang)].filter(Boolean).join(" · "));
  const f = s["fields-head"] ?? {};
  for (const k of ["eyebrow", "title", "lead"]) put(`srv.${k}`, pick(f[k], lang));
  const gl = s["gallery-head"] ?? {};
  for (const k of ["eyebrow", "title", "hint"]) put(`gl.${k}`, pick(gl[k], lang));
  const d = s["documents-head"] ?? {};
  for (const k of ["eyebrow", "title", "lead"]) put(`cp.${k}`, pick(d[k], lang));
  // The drop-down lists' labels: property types and contact form interests
  for (const i of content.lists?.ptype ?? []) put(`type.${i.code}`, pick(i.label, lang));
  for (const i of content.lists?.interest ?? []) put(`int.${i.code}`, pick(i.label, lang));
  return out;
}

/** The search texts the drop-down lists edit (locations, amenities) */
export function searchOverrides(content, lang) {
  if (!content) return {};
  const out = {};
  for (const i of content.lists?.loc ?? []) out[`loc.${i.code}`] = pick(i.label, lang);
  for (const i of content.lists?.amen ?? []) out[`amen.${i.code}`] = pick(i.label, lang);
  return out;
}

/**
 * The details the website shows, from the dashboard or the built-in copy: contact, links, social
 * accounts, logos, the About photo and values, the numbers band, services, gallery, articles, documents,
 * the search lists' choices (turned on) and maintenance mode.
 */
export function siteOf(content, lang) {
  const s = content?.sections ?? {};
  const g = s.general ?? {};
  const a = s.about ?? {};
  const c = s.contact ?? {};
  const l = s.links ?? {};
  const choices = (list, fallback) => (content?.lists?.[list] ? content.lists[list].filter((i) => i.on).map((i) => i.code) : fallback);
  const phone = c.phone || PHONE;
  return {
    phone,
    phoneTel: `+${phone.replace(/\D/g, "")}`,
    email: c.email || EMAIL,
    whatsapp: c.whatsapp || WHATSAPP,
    map: c.map || "",
    linksPage: l.linksPage || LINKS_PAGE,
    social: l.social
      ? l.social
          .filter((x) => x.on && x.url)
          .map((x) => ({ href: x.url, icon: NET_ICON[x.net]?.[0] ?? "i-link", cls: NET_ICON[x.net]?.[1] ?? "", name: NET_NAME[x.net] ?? x.net }))
      : SOCIAL,
    /** Link Control's menu and footer links: [{ label, href, tab, on }] (null: the built-in ones) */
    menu: l.menu ? l.menu.map((x) => ({ label: pick(x.label, lang), href: x.href, tab: x.tab, on: x.on })) : null,
    footer: l.footer ? l.footer.map((x) => ({ label: pick(x.label, lang), href: x.href, tab: x.tab, on: x.on })) : null,
    logo: g.logo || IMG.logo,
    logoWhite: g.logoWhite || IMG.white,
    aboutImg: a.img || IMG.about,
    year: a.year || 2026,
    /** About's text: the paragraphs in this language (null: the built-in two) */
    aboutParagraphs: a.paragraphs?.length ? a.paragraphs.map((x) => pick(x.text, lang)).filter(Boolean) : null,
    /** About's values: [{ icon, title, text }] (null: the built-in three) */
    values: a.values?.length ? a.values.map((v) => ({ icon: v.i, title: pick(v.t, lang), text: pick(v.d, lang) })) : null,
    /** The numbers band: [{ prefix, value, label }] (null: the built-in three) */
    stats: g.stats?.length ? g.stats.map((x) => ({ prefix: x.prefix, value: x.value, label: pick(x.label, lang) })) : null,
    /** Fields of Work: [{ title, text, tags }] (null: the built-in four) */
    services: content?.items?.fields?.length
      ? content.items.fields.map((x) => ({ title: pick(x.title, lang), text: pick(x.desc, lang), tags: pick(x.tags, lang).split(/[,،]/).map((t) => t.trim()).filter(Boolean) }))
      : null,
    /** Photos and Videos (null: the built-in six) */
    gallery: content?.items?.gallery ?? null,
    companies: content?.items?.companies ?? [],
    partners: content?.items?.partners ?? [],
    articles: content?.articles ?? null,
    documents: content?.documents ?? null,
    locations: choices("loc", LOCS),
    types: choices("ptype", PTYPES),
    amenities: choices("amen", AMEN),
    interests: choices("interest", ["invest", "buy", "lease", "manage", "wukair", "other"]),
    maintenance: Boolean(g.maint),
    maintenanceMessage: pick(g.maintMsg, lang),
    langSwitch: g.langSwitch !== false,
    seo: { title: pick(g.seoTitle, lang), description: pick(g.seoDesc, lang), image: g.shareImg || "" },
    hasContent: Boolean(content),
  };
}

/** The built-in articles and documents in the dashboard's shape, for when the content isn't there */
export const FALLBACK = { POSTS, DOCS };

/**
 * A website link ("#about" -> the About section) in a Link Control list: { show, label } for the
 * website's own item, from `links` (null: shown with its built-in label)
 */
export function linkFor(links, token, fallback) {
  if (!links) return { show: true, label: fallback };
  const item = links.find((x) => x.href === `#${token}`);
  if (!item) return { show: true, label: fallback };
  return { show: item.on, label: item.label || fallback };
}

/** Link Control's own links (not one of the website's sections), turned on */
export const extraLinks = (links) => (links ?? []).filter((x) => x.on && !x.href.startsWith("#"));

/** A WhatsApp chat with TAM (Contact & Working Hours' number), with a first message filled in */
export const waLink = (site, text) => `https://wa.me/${site.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Link Control's "Our Links page" is this website's own /links page (then it opens in the same tab) */
export function isOwnLinksPage(url) {
  try {
    const u = new URL(url);
    const own = new URL(process.env.SITE_URL || "https://tam.com.qa");
    const host = (h) => h.replace(/^www\./, "");
    return host(u.hostname) === host(own.hostname) && /^\/(en\/|ar\/)?links\/?$/.test(u.pathname);
  } catch {
    return false;
  }
}
