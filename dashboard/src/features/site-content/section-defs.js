"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";
import { WarnLine } from "./components/section-form";

// The settings-style website sections, as in the prototype (pages/website-sections.js). The API checks
// the same rules (dashboard-api/src/modules/site-content/schemas.ts). Labels are keys under siteContent.

const VALUE_ICONS = ["bond", "gem", "grow", "shield", "users", "key", "chart", "home", "design", "mega"];
const NETWORKS = ["instagram", "tiktok", "snapchat", "facebook", "youtube", "x", "linkedin", "whatsapp"];
const linkOk = (v) =>
  /^#[a-z0-9-]+$/i.test(v) || /^\/[^\s]*$/.test(v) || /^https:\/\/[^\s.]+\.[^\s]+$/.test(v) || /^(mailto|tel):[^\s]+$/.test(v) ? "" : "lk.v.href";

// ---------------------------------------------------------------- General Settings

export const GENERAL = {
  key: "general",
  title: "gs.title",
  sub: "gs.sub",
  saved: "gs.saved",
  top: (d, t) => d.maint && <WarnLine>{t("gs.maintOn")}</WarnLine>,
  parts: [
    {
      t: "gs.s.identity",
      s: "gs.s.identityHint",
      fields: [
        { k: "name", type: "bi", label: "gs.f.name", req: true, max: 60 },
        { k: "tagline", type: "bi", label: "gs.f.tagline", req: true, max: 90 },
        { k: "logo", type: "picture", label: "gs.f.logo", req: true, logo: true },
        { k: "logoWhite", type: "picture", label: "gs.f.logoWhite", req: true, logo: true, dark: true, hint: "gs.f.logoWhiteHint" },
      ],
    },
    {
      t: "gs.s.home",
      s: "gs.s.homeHint",
      fields: [
        { k: "heroEyebrow", type: "bi", label: "gs.f.heroEyebrow", req: true, max: 60 },
        { k: "heroTitle", type: "bi", label: "gs.f.heroTitle", req: true, max: 90 },
        { k: "heroLead", type: "bi", label: "gs.f.heroLead", req: true, area: true, rows: 3, max: 240 },
        {
          k: "stats",
          type: "rows",
          label: "sd.stats",
          hint: "sd.statsHint",
          add: "gs.addStat",
          item: "gs.stat",
          max: 4,
          title: (r) => `${r.prefix ?? ""}${r.value == null ? "" : Number(r.value).toLocaleString("en-US")} ${r.label?.en ?? ""}`.trim(),
          blank: () => ({ prefix: "", value: null, label: { en: "", ar: "" } }),
          fields: [
            { k: "prefix", type: "select", label: "sd.prefix", opts: (t) => [["", t("none")], ["+", "+"]] },
            { k: "value", type: "num", label: "sd.value", req: true, max: 7 },
            { k: "label", type: "bi", label: "sd.label", req: true, max: 40 },
          ],
        },
      ],
    },
    {
      t: "gs.s.seo",
      s: "gs.s.seoHint",
      fields: [
        { k: "seoTitle", type: "bi", label: "gs.f.seoTitle", req: true, max: 70, hint: "gs.f.seoTitleHint" },
        { k: "seoDesc", type: "bi", label: "gs.f.seoDesc", req: true, area: true, rows: 3, max: 200, hint: "gs.f.seoDescHint" },
        { k: "shareImg", type: "picture", label: "gs.f.shareImg", req: true, hint: "gs.f.shareImgHint" },
      ],
    },
    {
      t: "gs.s.lang",
      fields: [
        { k: "defLang", type: "select", label: "gs.f.defLang", hint: "gs.f.defLangHint", opts: (t) => [["en", t("en")], ["ar", t("ar")]] },
        { k: "langSwitch", type: "toggle", label: "gs.f.langSwitch", hint: "gs.f.langSwitchHint" },
      ],
    },
    { t: "gs.s.notify", fields: [{ k: "notifyEmail", type: "email", label: "gs.f.notifyEmail", req: true, max: 120, hint: "gs.f.notifyEmailHint", full: true }] },
    {
      t: "gs.s.status",
      fields: [
        { k: "maint", type: "toggle", label: "gs.f.maint", hint: "gs.f.maintHint", full: true },
        { k: "maintMsg", type: "bi", label: "gs.f.maintMsg", area: true, rows: 3, max: 300, req: (d) => Boolean(d.maint) },
      ],
    },
  ],
};

// ---------------------------------------------------------------- About the Group

export const ABOUT = {
  key: "about",
  title: "ab.title",
  sub: "ab.sub",
  saved: "ab.saved",
  parts: [
    {
      t: "ab.s.head",
      s: "ab.s.headHint",
      fields: [
        { k: "eyebrow", type: "bi", label: "ab.f.eyebrow", req: true, max: 40 },
        { k: "title", type: "bi", label: "ab.f.title", req: true, max: 80 },
        { k: "motto", type: "bi", label: "ab.f.motto", req: true, max: 90 },
      ],
    },
    {
      t: "ab.s.founded",
      s: "ab.s.foundedHint",
      fields: [
        { k: "year", type: "num", label: "ab.f.year", req: true, max: 4, check: (v) => (v < 1900 || v > 2100 ? "ab.v.year" : "") },
        { k: "place", type: "bi", label: "ab.f.place", req: true, max: 60 },
      ],
    },
    {
      t: "ab.s.text",
      s: "ab.s.textHint",
      side: ({ draft, setDraft, t }) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setDraft({ ...draft, paragraphs: [...(draft.paragraphs ?? []), { text: { en: "", ar: "" } }] });
            // The new paragraph is at the end of the list: bring it into view, ready to type
            requestAnimationFrame(() => {
              const added = [...document.querySelectorAll('[data-row="paragraphs"]')].at(-1);
              added?.scrollIntoView({ behavior: "smooth", block: "center" });
              added?.querySelector("textarea")?.focus({ preventScroll: true });
            });
          }}
        >
          <Plus aria-hidden />
          {t("ab.addParagraph")}
        </Button>
      ),
      fields: [
        {
          k: "paragraphs",
          type: "rows",
          label: "ab.f.paragraphs",
          item: "ab.paragraph",
          min: 1,
          minErr: "ab.v.paragraphs",
          // Added with the button at the top of the panel
          noAddButton: true,
          fields: [{ k: "text", type: "bi", label: "ab.f.pText", req: true, area: true, rows: 6, max: 3200 }],
        },
      ],
    },
    {
      t: "ab.s.values",
      s: "ab.s.valuesHint",
      fields: [
        {
          k: "values",
          type: "rows",
          label: "ab.f.values",
          add: "ab.addValue",
          item: "ab.value",
          max: 6,
          min: 1,
          minErr: "ab.v.values",
          title: (r) => r.t?.en,
          blank: () => ({ i: "bond", t: { en: "", ar: "" }, d: { en: "", ar: "" } }),
          fields: [
            { k: "i", type: "select", label: "icon", opts: (t) => VALUE_ICONS.map((k) => [k, t(`icn.${k}`)]) },
            { k: "t", type: "bi", label: "ab.f.vTitle", req: true, max: 40 },
            { k: "d", type: "bi", label: "ab.f.vText", req: true, max: 90 },
          ],
        },
      ],
    },
    { t: "ab.s.photo", fields: [{ k: "img", type: "picture", label: "ab.f.img", req: true }] },
  ],
};

// ---------------------------------------------------------------- Contact & Working Hours

const WEEK = [6, 0, 1, 2, 3, 4, 5]; // Saturday first, as in Qatar
const dayName = (d, lang, short) => new Intl.DateTimeFormat(lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB", { weekday: short ? "short" : "long" }).format(new Date(2026, 0, 4 + d));
// "9:00 am" in English (as the website writes it), "9:00 ص" in Arabic
const timeText = (hhmm, lang) => {
  const text = new Intl.DateTimeFormat(lang === "ar" ? "ar-QA-u-nu-latn" : "en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(`2026-01-01T${hhmm}:00`)).replace(/[  ]/g, " ");
  return lang === "ar" ? text : text.toLowerCase();
};

/**
 * The website's "working days" and "hours" text from the table (the prototype's hoursSummary): runs of
 * open days ("Sat - Thu"), and their hours, grouped when days share them.
 */
export function hoursSummary(hours, lang) {
  const week = WEEK.map((d) => hours.find((h) => h.d === d) ?? { d, open: false });
  const ar = lang === "ar";
  const sep = ar ? "، " : ", ";
  const name = (i) => dayName(week[i].d, lang, !ar);
  const span = (a, b) => (a === b ? name(a) : b - a === 1 ? name(a) + sep + name(b) : `${name(a)} - ${name(b)}`);
  const range = (h) => (h.from && h.to ? `${timeText(h.from, lang)} – ${timeText(h.to, lang)}` : "");
  const runs = [];
  week.forEach((h, i) => {
    if (!h.open) return;
    const last = runs.at(-1);
    if (last && last.b === i - 1) last.b = i;
    else runs.push({ a: i, b: i });
  });
  if (!runs.length) return { days: "", time: "" };
  const days = runs.length === 1 && runs[0].a === 0 && runs[0].b === 6 ? (ar ? "يوميًا" : "Every day") : runs.map((r) => span(r.a, r.b)).join(sep);
  const groups = [];
  week.forEach((h, i) => {
    if (!h.open) return;
    const k = `${h.from}-${h.to}`;
    const last = groups.at(-1);
    if (last && last.b === i - 1 && last.k === k) last.b = i;
    else groups.push({ a: i, b: i, k });
  });
  const same = groups.every((g) => g.k === groups[0].k);
  const time = same ? range(week[groups[0].a]) : groups.map((g) => `${span(g.a, g.b)} ${range(week[g.a])}`).join(ar ? "، " : " · ");
  return { days, time };
}

const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const hoursMismatch = (d) => {
  const en = hoursSummary(d.hours ?? [], "en");
  const ar = hoursSummary(d.hours ?? [], "ar");
  return norm(d.days?.en) !== norm(en.days) || norm(d.days?.ar) !== norm(ar.days) || norm(d.time?.en) !== norm(en.time) || norm(d.time?.ar) !== norm(ar.time);
};

/** The week, Saturday first: open or closed, and the times */
function HoursTable({ value = [], onChange, errs, path, id }) {
  const t = useTranslations("siteContent");
  const format = useFormatter();
  const rows = WEEK.map((d) => ({ d, i: value.findIndex((h) => h.d === d) })).filter((r) => r.i > -1);
  const set = (i, key, v) => onChange(`${path}.${i}.${key}`, v);
  return (
    <div className="grid gap-2" data-field-error={errs?.[path] ? true : undefined}>
      <span className="caps !text-[0.74rem] font-bold text-ink-2 [html[lang=ar]_&]:!text-[0.86rem]">{t("hr.week")}</span>
      {rows.map(({ d, i }) => {
        const h = value[i];
        const day = format.dateTime(new Date(2026, 0, 4 + d), { weekday: "long" });
        const bad = h.open && (!h.from || !h.to || h.from >= h.to);
        return (
          <div key={d} className={cn("grid grid-cols-[110px_auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-line px-3 py-2 max-sm:grid-cols-[minmax(0,1fr)_auto]", h.open ? "bg-surface" : "bg-surface-2")}>
            <b className="font-semibold">{day}</b>
            <span className="inline-flex items-center gap-2 text-[0.88rem] text-ink-2">
              <Switch checked={h.open} onChange={(open) => set(i, "open", open)} label={`${day}: ${t("hr.open")}`} />
              {t(h.open ? "hr.open" : "hr.closed")}
            </span>
            {h.open ? (
              <span className="flex items-center gap-2 max-sm:col-span-2" dir="ltr">
                <Input type="time" id={`${id}-${d}-from`} value={h.from} aria-label={`${day} · ${t("hr.from")}`} aria-invalid={bad} onChange={(e) => set(i, "from", e.target.value)} className="h-10 w-36" />
                <span aria-hidden>–</span>
                <Input type="time" id={`${id}-${d}-to`} value={h.to} aria-label={`${day} · ${t("hr.to")}`} aria-invalid={bad} onChange={(e) => set(i, "to", e.target.value)} className="h-10 w-36" />
              </span>
            ) : (
              <span className="text-[0.86rem] text-muted max-sm:col-span-2">{t("hr.closedNote")}</span>
            )}
          </div>
        );
      })}
      {errs?.[path] && <p className="text-[0.86rem] text-danger">{errs[path]}</p>}
    </div>
  );
}

export const CONTACT = {
  key: "contact",
  title: "ct.title",
  sub: "ct.sub",
  saved: "ct.saved",
  parts: [
    {
      t: "sd.contact",
      s: "sd.contactHint",
      fields: [
        { k: "phone", type: "tel", label: "sd.phone", req: true, max: 30 },
        { k: "whatsapp", type: "num", str: true, label: "sd.wa", req: true, max: 11, hint: "sd.waHint", check: (v) => (/^974\d{8}$/.test(String(v)) ? "" : "sd.v.wa") },
        { k: "email", type: "email", label: "sd.email", req: true, max: 120 },
        { k: "map", type: "url", label: "ct.f.map", max: 300, hint: "ct.f.mapHint" },
        { k: "office", type: "bi", label: "sd.office", req: true, max: 80 },
      ],
    },
    {
      t: "ct.s.hours",
      s: "ct.s.hoursHint",
      note: (d, { t }) => hoursMismatch(d) && <WarnLine>{t("ct.mismatch")}</WarnLine>,
      side: ({ draft, setDraft, t }) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            const en = hoursSummary(draft.hours, "en");
            const ar = hoursSummary(draft.hours, "ar");
            setDraft({ ...draft, days: { en: en.days, ar: ar.days }, time: { en: en.time, ar: ar.time } });
          }}
        >
          <RefreshCw aria-hidden />
          {t("ct.gen")}
        </Button>
      ),
      fields: [
        {
          k: "hours",
          type: "hours",
          check: (h) => (!h?.some((x) => x.open) ? "ct.v.open" : h.some((x) => x.open && (!x.from || !x.to || x.from >= x.to)) ? "ct.v.time" : ""),
          render: (props) => <HoursTable {...props} />,
        },
        { k: "days", type: "bi", label: "ct.f.days", req: true, max: 60, hint: "ct.f.daysHint" },
        { k: "time", type: "bi", label: "ct.f.time", req: true, max: 140 },
      ],
    },
  ],
};

// ---------------------------------------------------------------- Link Control

const linkRows = (k) => ({
  k,
  type: "rows",
  label: `lk.f.${k}`,
  hint: `lk.f.${k}Hint`,
  add: "lk.addLink",
  item: "lk.link",
  max: 14,
  title: (r) => r.label?.en || r.href,
  blank: () => ({ label: { en: "", ar: "" }, href: "#", tab: false, on: true }),
  fields: [
    { k: "label", type: "bi", label: "lk.f.label", req: true, max: 40 },
    { k: "href", type: "text", label: "lk.f.href", req: true, ltr: true, full: true, max: 300, ph: "#about", check: linkOk },
    { k: "tab", type: "toggle", label: "lk.f.tab" },
    { k: "on", type: "toggle", label: "lk.f.on" },
  ],
});

export const LINKS = {
  key: "links",
  title: "lk.title",
  sub: "lk.sub",
  saved: "lk.saved",
  parts: [
    {
      t: "lk.s.menu",
      s: "lk.s.menuHint",
      note: (d, { t }) => (
        <p className="mb-4 text-[0.86rem] text-muted">
          {t("lk.anchors")}{" "}
          <code dir="ltr" className="rounded-md bg-surface-3 px-1.5 py-0.5 text-[0.8rem]">
            #home #about #project #properties #rent #sale #services #gallery #blog #profile #contact
          </code>
        </p>
      ),
      fields: [linkRows("menu")],
    },
    { t: "lk.s.footer", s: "lk.s.footerHint", fields: [linkRows("footer")] },
    {
      t: "sd.social",
      s: "sd.socialHint",
      fields: [
        {
          k: "social",
          type: "rows",
          label: "lk.f.social",
          add: "lk.addSocial",
          item: "lk.link",
          max: 8,
          title: (r, t) => t(`net.${r.net}`),
          blank: () => ({ net: "instagram", url: "", on: true }),
          fields: [
            { k: "net", type: "select", label: "lk.f.net", opts: (t) => NETWORKS.map((n) => [n, t(`net.${n}`)]) },
            { k: "url", type: "url", label: "lk.f.url", req: true, max: 300 },
            { k: "on", type: "toggle", label: "lk.f.on" },
          ],
        },
      ],
    },
    { t: "sd.links", s: "lk.s.pageHint", fields: [{ k: "linksPage", type: "url", label: "lk.f.page", req: true, max: 300, full: true }] },
  ],
};
