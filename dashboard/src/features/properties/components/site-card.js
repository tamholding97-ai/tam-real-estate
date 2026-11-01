"use client";

import { BedDouble, Building2, Camera, MapPin, Ruler } from "lucide-react";
import { useLists } from "@/features/lists/hooks/use-lists";
import { cn } from "@/lib/cn";

// A property's card as tam.com.qa draws it (website/src/components/site/property-card.js), in the
// website's own colours and words, for either language, whatever the dashboard's language is.

const WORDS = {
  en: {
    rent: "For rent",
    buy: "For sale",
    excl: "Exclusive",
    from: "From",
    rentFrom: "Rent from",
    buyFrom: "Buy from",
    perMonth: "/ month",
    onRequest: "Price on request",
    beds: "{n} beds",
    view: "View details",
  },
  ar: {
    rent: "للإيجار",
    buy: "للبيع",
    excl: "حصري",
    from: "من",
    rentFrom: "إيجار من",
    buyFrom: "شراء من",
    perMonth: "/ شهريًا",
    onRequest: "السعر عند الطلب",
    beds: "{n} غرف نوم",
    view: "عرض التفاصيل",
  },
};

// The website's number formats (Latin digits in both languages)
const num = (n) => Number(n).toLocaleString("en-US");
const money = (n, lang) => (lang === "ar" ? `${num(n)} ر.ق` : `QAR ${num(n)}`);
const moneyShort = (n, lang) => {
  const v = n >= 1e6 ? Math.round(n / 1e5) / 10 + (lang === "ar" ? " مليون" : "M") : n >= 1e3 ? Math.round(n / 1e3) + (lang === "ar" ? " ألف" : "K") : String(n);
  return lang === "ar" ? `${v} ر.ق` : `QAR ${v}`;
};

/** A listing's text in one language, falling back to English */
const L = (l, key, lang) => (lang === "ar" ? l[`${key}Ar`] || l[`${key}En`] : l[`${key}En`]) || "";

export function PriceLines({ l, lang, tone = "site" }) {
  const w = WORDS[lang];
  const purposes = l.purposes?.length ? l.purposes : ["rent"];
  const row = (pur, sub) => {
    const v = Number(pur === "rent" ? l.rentFrom : l.buyFrom) || 0;
    if (!v) return <span className="text-[1.22rem] font-bold">{w.onRequest}</span>;
    return (
      <span className={cn("flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5", sub && "[&>b]:text-[0.95rem] [&>b]:font-semibold")}>
        <small className={cn("text-[0.72rem] font-semibold uppercase tracking-[0.08em] [html[lang=ar]_&]:tracking-normal", tone === "site" ? "text-[#587284]" : "text-muted")}>
          {sub ? w[pur === "rent" ? "rentFrom" : "buyFrom"] : w.from}
        </small>
        <b className="text-[1.22rem] font-bold tabular-nums">{sub && pur === "buy" ? moneyShort(v, lang) : money(v, lang)}</b>
        {pur === "rent" && <small className={cn("text-[0.86rem]", tone === "site" ? "text-[#2d4d60]" : "text-ink-2")}>{w.perMonth}</small>}
      </span>
    );
  };
  return (
    <div className={cn("grid gap-px", tone === "site" ? "text-[#094a6a]" : "text-accent")}>
      {row(purposes[0], false)}
      {purposes.slice(1).map((p) => (
        <span key={p}>{row(p, true)}</span>
      ))}
    </div>
  );
}

export function SiteBadges({ l, lang, hiddenLabel }) {
  const w = WORDS[lang];
  const badge = "rounded-lg px-2.5 py-[5px] text-[0.68rem] font-bold uppercase tracking-[0.1em] [&:lang(ar)]:text-[0.8rem] [&:lang(ar)]:tracking-normal";
  return (
    <span className="absolute start-3 top-3 flex flex-wrap gap-1.5" lang={lang}>
      {hiddenLabel && <span className={cn(badge, "bg-[#3a3f45] text-white")}>{hiddenLabel}</span>}
      {(l.purposes ?? []).map((p) => (
        <span key={p} className={cn(badge, "bg-white text-[#094a6a]")}>
          {w[p]}
        </span>
      ))}
      {l.isExclusive && <span className={cn(badge, "bg-[#094a6a] text-white")}>{w.excl}</span>}
    </span>
  );
}

export function specsOf(l, lang) {
  const w = WORDS[lang];
  const a = Number(l.bedsMin) || Number(l.bedsMax);
  const b = Number(l.bedsMax) || Number(l.bedsMin);
  return [
    a ? { icon: BedDouble, text: w.beds.replace("{n}", a === b ? a : `${Math.min(a, b)}–${Math.max(a, b)}`) } : null,
    L(l, "unitLabel", lang) ? { icon: Building2, text: L(l, "unitLabel", lang) } : null,
    L(l, "size", lang) ? { icon: Ruler, text: L(l, "size", lang) } : null,
  ].filter(Boolean);
}

/** (listing, lang) -> "Villas · Compounds": its types' labels from the Property types drop-down list */
export function useTypesLine() {
  const { data } = useLists();
  return (l, lang) =>
    (l.types ?? [])
      .map((code) => {
        const item = data?.ptype?.find((i) => i.code === code);
        return item ? (lang === "ar" ? item.ar || item.en : item.en) : code;
      })
      .join(" · ");
}
export const photoUrl = (p) => p?.preview ?? p?.previewThumb ?? null;

/** The website's card for `l` (API or editor fields) in `lang` */
export function SiteCard({ l, lang }) {
  const w = WORDS[lang];
  const typesLine = useTypesLine();
  const photos = l.photos ?? [];
  return (
    <article
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn(
        "grid grid-rows-[auto_1fr] overflow-hidden rounded-[22px] border border-[rgb(9_74_106/0.1)] bg-white leading-normal text-[#06304a] shadow-[0_24px_50px_-40px_rgb(6_48_74/0.5)]",
        lang === "ar" ? "font-[family-name:var(--font-arabic)] leading-[1.7]" : "font-[family-name:var(--font-jost)]",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#094a6a]">
        {photoUrl(photos[0]) && (
          // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
          <img src={photoUrl(photos[0])} alt="" className="size-full object-cover" />
        )}
        <SiteBadges l={l} lang={lang} />
        <span className="absolute bottom-3 end-3 inline-flex items-center gap-[5px] rounded-lg bg-[rgb(3_26_40/0.72)] px-[9px] py-1 text-[0.78rem] font-semibold text-white">
          <Camera className="size-3.5" aria-hidden />
          {photos.length}
        </span>
      </div>
      <div className="flex flex-col gap-2 px-5 pb-5 pt-[18px]">
        <PriceLines l={l} lang={lang} />
        <h3 className={cn("text-[1.32rem] leading-tight text-[#06304a]", lang === "ar" ? "font-[family-name:var(--font-reem-kufi)] font-semibold leading-snug" : "font-[family-name:var(--font-marcellus)]")}>
          {L(l, "name", lang) || "—"}
          {L(l, "sub", lang) && <small className="mt-0.5 block font-[family-name:inherit] text-[0.88rem] text-[#587284]">{L(l, "sub", lang)}</small>}
        </h3>
        <p className={cn("text-[0.74rem] font-bold uppercase text-[#0a7c90]", lang === "ar" ? "text-[0.86rem]" : "tracking-[0.14em]")}>{typesLine(l, lang)}</p>
        <p className="flex items-center gap-1.5 text-[0.98rem] text-[#2d4d60]">
          <MapPin className="size-[17px] shrink-0 text-[#0a7c90]" aria-hidden />
          {L(l, "area", lang) || "—"}
        </p>
        <p className="line-clamp-2 text-[0.92rem] text-[#2d4d60]">{L(l, "description", lang)}</p>
        <ul className="mt-auto flex flex-wrap gap-x-[18px] gap-y-2 border-t border-[rgb(9_74_106/0.14)] pt-3 text-[0.9rem]">
          {specsOf(l, lang).map(({ icon: Icon, text }) => (
            <li key={text} className="inline-flex items-center gap-[7px]">
              <Icon className="size-[17px] text-[#0a7c90]" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
        <div className="mt-1.5 flex items-center gap-2" aria-hidden>
          <span className={cn("inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-[#094a6a] text-white", lang === "ar" ? "text-[0.9rem] font-semibold" : "text-[0.74rem] font-medium uppercase tracking-[0.12em]")}>
            {w.view}
          </span>
          <span className="grid size-[42px] place-items-center rounded-full bg-[#25d366] text-white">
            <svg viewBox="0 0 24 24" className="size-5 fill-current">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1 0-1.4.8-2.2 1-2.5.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 .9c.3.2.5.2.6.4.1.1.1.7-.1 1.4Z" />
            </svg>
          </span>
        </div>
      </div>
    </article>
  );
}

/** The editor's checklist (the API checks the same before a listing can be shown) */
export function missingForWebsite(v) {
  const blank = (s) => !String(s ?? "").trim();
  return {
    name: blank(v.nameEn) || blank(v.nameAr),
    area: blank(v.areaEn) || blank(v.areaAr),
    type: !v.types?.length,
    purpose: !v.purposes?.length,
    description: blank(v.descriptionEn) || blank(v.descriptionAr),
    features: (v.features ?? []).some((f) => blank(f.en) !== blank(f.ar)),
    photo: !v.photos?.length,
  };
}
