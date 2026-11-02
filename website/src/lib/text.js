import { DOCS, IMG, POSTS } from "@/content/site";
import { ALT, ARIA, MSG, PLACEHOLDER, POST_BODY, PX, TEXT } from "@/content/text";
import { searchOverrides, siteOf, textOverrides } from "./site-content";

// The draft's text helpers for one language: T (page texts), X (search and account texts),
// M (contact and download texts), and its number and price formats, with the dashboard's content
// (`content`, lib/content) over the built-in texts, and `site` (contact, links, lists…, lib/site-content).
// Works on the server and in the browser.

/** Texts the draft only has in Arabic */
const EN_EXTRA = { "pc.price": "Price on request" };

/** "3 min read" / "قراءة في 3 دقائق" */
const readLabel = (n, lang) => {
  if (lang !== "ar") return `${n} min read`;
  return `قراءة في ${n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : n <= 10 ? `${n} دقائق` : `${n} دقيقة`}`;
};
const escapeHtml = (v) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** An article's body as written in the dashboard (blank lines between paragraphs, "## " a heading) -> the page's markup */
const bodyHtml = (text) =>
  text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => (block.startsWith("## ") ? `<h3>${escapeHtml(block.slice(3).trim())}</h3>` : `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`))
    .join("");

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m)) : s);

export function texts(locale, content = null) {
  const lang = locale === "ar" ? "ar" : "en";
  const over = textOverrides(content, lang);
  const searchOver = searchOverrides(content, lang);
  const T = (k) => over[k] ?? TEXT[lang][k] ?? EN_EXTRA[k] ?? TEXT.en[k] ?? "";
  const X = (k, vars) => fill(searchOver[k] ?? PX[lang][k] ?? PX.en[k] ?? "", vars);
  const M = (k, vars) => fill(MSG[lang][k] ?? MSG.en[k] ?? "", vars);
  const num = (n) => Number(n).toLocaleString("en-US");
  const money = (n) => (lang === "ar" ? `${num(n)} ر.ق` : `QAR ${num(n)}`);
  const moneyShort = (n) => {
    const v = n >= 1e6 ? Math.round(n / 1e5) / 10 + (lang === "ar" ? " مليون" : "M") : n >= 1e3 ? Math.round(n / 1e3) + (lang === "ar" ? " ألف" : "K") : String(n);
    return lang === "ar" ? `${v} ر.ق` : `QAR ${v}`;
  };
  const site = siteOf(content, lang);
  const L = (o) => (o ? o[lang] || o.en || "" : "");
  const catLabel = (code) => L(content?.lists?.cat?.find((i) => i.code === code)?.label) || code;
  /** The blog: [{ slug, cat, title, excerpt, html, cover, read, featured }], the dashboard's or the built-in three */
  const posts = site.articles
    ? site.articles.map((a) => ({
        slug: a.slug,
        cat: catLabel(a.category),
        title: L(a.title),
        excerpt: L(a.excerpt),
        html: bodyHtml(L(a.body)),
        cover: a.cover || IMG.promenade,
        read: readLabel(a.readMinutes, lang),
        featured: a.featured,
      }))
    : POSTS.map((p, i) => ({
        slug: p.slug,
        cat: T(`${p.key}.cat`),
        title: T(`${p.key}.title`),
        excerpt: T(`${p.key}.ex`),
        html: POST_BODY[lang][i],
        cover: IMG[p.img],
        read: T(`${p.key}.read`),
        featured: i === 0,
      }));
  const size = (bytes) => (bytes >= 1048576 ? `${Math.round(bytes / 104857.6) / 10} MB` : `${Math.max(0.1, Math.round(bytes / 102.4) / 10)} KB`);
  /** Company Profile documents: [{ key, title, desc, type, size, pages, cover }] */
  const docs = site.documents
    ? site.documents.map((d) => ({ key: d.key, title: L(d.title), desc: L(d.description), type: d.type, size: d.size ? size(d.size) : "", pages: d.pages, cover: d.cover }))
    : DOCS.map((d) => ({ key: d.key, title: T(`${d.t}.title`), desc: T(`${d.t}.desc`), type: d.type, size: d.size, pages: d.pages ?? 0, cover: d.cover ? IMG[d.cover] : "" }));
  /** The gallery's photos: [{ src, thumb, alt, cap, album }] (videos join when the website shows them) */
  const GALLERY_KEYS = ["promenade", "cafes", "retail", "family", "wellness", "sports"];
  const gallery = site.gallery
    ? site.gallery
        .filter((g) => g.media?.type === "photo" && g.media.src)
        .map((g) => ({ src: g.media.src, thumb: g.media.thumb || g.media.src, alt: L(g.title), cap: L(g.title), album: g.album }))
    : GALLERY_KEYS.map((k) => ({ src: IMG[k], thumb: IMG[`${k}_t`] ?? IMG[k], alt: ALT[lang][`alt.${k}`] ?? "", cap: T(`cap.${k}`), album: "wukair" }));
  return {
    lang,
    site,
    posts,
    docs,
    gallery,
    T,
    X,
    M,
    /** Placeholder, screen-reader label, image description */
    P: (k) => PLACEHOLDER[lang][k] ?? PLACEHOLDER.en[k] ?? "",
    A: (k) => ARIA[lang][k] ?? ARIA.en[k] ?? "",
    ALT: (k) => ALT[lang][k] ?? ALT.en[k] ?? "",
    /** A listing's own text ({ en, ar }) */
    L,
    num,
    money,
    moneyShort,
    typeName: (t) => T(`type.${t}`),
    bedsLabel: (v) => (v === "any" ? X("bedsAny") : v === "1" ? X("beds1") : v === "5" ? X("beds5") : X("bedsN", { n: v })),
    countWords: (n) => {
      if (lang === "ar") return n === 1 ? "عقار واحد" : n === 2 ? "عقاران" : n <= 10 ? `${n} عقارات` : `${n} عقارًا`;
      return `${n} ${n === 1 ? "property" : "properties"}`;
    },
  };
}

/** Plain text of a text that may hold markup */
export const plain = (html) => html.replace(/<[^>]+>/g, "");
