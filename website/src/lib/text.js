import { ALT, ARIA, MSG, PLACEHOLDER, PX, TEXT } from "@/content/text";

// The draft's text helpers for one language: T (page texts), X (search and account texts),
// M (contact and download texts), and its number and price formats. Works on the server and in the
// browser.

/** Texts the draft only has in Arabic */
const EN_EXTRA = { "pc.price": "Price on request" };

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m)) : s);

export function texts(locale) {
  const lang = locale === "ar" ? "ar" : "en";
  const T = (k) => TEXT[lang][k] ?? EN_EXTRA[k] ?? TEXT.en[k] ?? "";
  const X = (k, vars) => fill(PX[lang][k] ?? PX.en[k] ?? "", vars);
  const M = (k, vars) => fill(MSG[lang][k] ?? MSG.en[k] ?? "", vars);
  const num = (n) => Number(n).toLocaleString("en-US");
  const money = (n) => (lang === "ar" ? `${num(n)} ر.ق` : `QAR ${num(n)}`);
  const moneyShort = (n) => {
    const v = n >= 1e6 ? Math.round(n / 1e5) / 10 + (lang === "ar" ? " مليون" : "M") : n >= 1e3 ? Math.round(n / 1e3) + (lang === "ar" ? " ألف" : "K") : String(n);
    return lang === "ar" ? `${v} ر.ق` : `QAR ${v}`;
  };
  return {
    lang,
    T,
    X,
    M,
    /** Placeholder, screen-reader label, image description */
    P: (k) => PLACEHOLDER[lang][k] ?? PLACEHOLDER.en[k] ?? "",
    A: (k) => ARIA[lang][k] ?? ARIA.en[k] ?? "",
    ALT: (k) => ALT[lang][k] ?? ALT.en[k] ?? "",
    /** A listing's own text ({ en, ar }) */
    L: (o) => (o ? o[lang] || o.en || "" : ""),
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
