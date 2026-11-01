"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ExternalLink, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { LibraryButton } from "@/features/media/components/media-picker";
import { useErrorMessage } from "@/hooks/use-error-message";
import { siteContentService } from "@/services/site-content.service";
import { useItemChange } from "./hooks/use-site-content";
import { StatusTabs } from "@/components/ui/status-tabs";
import { initials } from "@/lib/initials";
import { pictureUrl } from "./components/fields";

// The list-style website sections, as in the prototype (pages/website-sections.js). The API checks the
// same rules (dashboard-api/src/modules/site-content/schemas.ts). The sectors, partner types and albums
// are fixed until the drop-down lists (item 10).

const SECTORS = ["holding", "realestate", "investment", "facilities", "technology"];
const PARTNER_TYPES = ["technology", "project", "sponsor", "finance", "government"];
const ALBUMS = ["wukair", "vb26", "office", "events"];
const opts = (group, keys) => (t) => keys.map((k) => [k, t(`opts.${group}.${k}`)]);
const lang = () => (typeof document !== "undefined" && document.documentElement.lang === "ar" ? "ar" : "en");
const L = (o) => o?.[lang()] || o?.en || "";

function Logo({ src, name }) {
  const url = pictureUrl(src);
  return (
    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white p-1.5">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded picture
        <img src={url} alt="" className="max-h-full max-w-full object-contain" />
      ) : (
        <span className="font-display text-[1.1rem] text-[#094a6a]">{initials(name)}</span>
      )}
    </span>
  );
}

function LinkLine({ url }) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener" dir="ltr" className="inline-flex max-w-full items-center gap-1.5 truncate text-[0.85rem] text-accent hover:underline">
      {url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
    </a>
  );
}

const kicker = "caps !text-[0.7rem] font-bold text-gold-ink [html[lang=ar]_&]:!text-[0.84rem]";
const cardTitle = "font-display text-[1.15rem] leading-tight text-ink [html[lang=ar]_&]:font-semibold";

export const COMPANIES = {
  section: "companies",
  head: "companies-head",
  title: "gc.title",
  sub: "gc.sub",
  note: "gc.note",
  add: "gc.add",
  empty: "gc.empty",
  headFields: [
    { k: "title", type: "bi", label: "ld.f.title", req: true, max: 80 },
    { k: "lead", type: "bi", label: "ld.f.lead", area: true, rows: 2, max: 240 },
  ],
  nameOf: (x) => L(x.name),
  blank: () => ({ name: { en: "", ar: "" }, sector: SECTORS[0], logo: "", desc: { en: "", ar: "" }, url: "" }),
  fields: [
    { k: "name", type: "bi", label: "gc.f.name", req: true, max: 60 },
    { k: "sector", type: "select", label: "gc.f.sector", opts: opts("sector", SECTORS) },
    { k: "url", type: "url", label: "gc.f.url", max: 200 },
    { k: "logo", type: "picture", label: "gc.f.logo", logo: true },
    { k: "desc", type: "bi", label: "gc.f.desc", req: true, area: true, rows: 3, max: 320 },
  ],
  card: (x, i, t) => (
    <>
      <div className="flex items-center gap-3">
        <Logo src={x.logo} name={L(x.name)} />
        <div className="grid min-w-0 gap-0.5">
          <p className={kicker}>{t(`opts.sector.${x.sector}`)}</p>
          <h3 className={cardTitle}>{L(x.name)}</h3>
          <LinkLine url={x.url} />
        </div>
      </div>
      <p className="line-clamp-3 text-[0.9rem] text-ink-2">{L(x.desc)}</p>
    </>
  ),
};

export const FIELDS = {
  section: "fields",
  head: "fields-head",
  title: "fw.title",
  sub: "fw.sub",
  add: "fw.add",
  empty: "fw.empty",
  grid: "sm:grid-cols-2",
  headFields: [
    { k: "eyebrow", type: "bi", label: "ld.f.eyebrow", req: true, max: 40 },
    { k: "title", type: "bi", label: "ld.f.title", req: true, max: 80 },
    { k: "lead", type: "bi", label: "ld.f.lead", area: true, rows: 2, max: 260 },
  ],
  nameOf: (x) => L(x.title),
  blank: () => ({ title: { en: "", ar: "" }, desc: { en: "", ar: "" }, tags: { en: "", ar: "" } }),
  fields: [
    { k: "title", type: "bi", label: "fw.f.title", req: true, max: 60 },
    { k: "desc", type: "bi", label: "fw.f.desc", req: true, area: true, rows: 5, max: 1200 },
    { k: "tags", type: "bi", label: "fw.f.tags", max: 120, hint: "fw.f.tagsHint" },
  ],
  card: (x, i) => {
    const tags = L(x.tags)
      .split(/[,،]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return (
      <>
        <div className="flex items-center gap-3">
          <span className="font-display text-[1.6rem] leading-none text-gold-ink tabular-nums">{String(i + 1).padStart(2, "0")}</span>
          <h3 className={cardTitle}>{L(x.title)}</h3>
        </div>
        <p className="line-clamp-4 text-[0.9rem] text-ink-2">{L(x.desc)}</p>
        {tags.length > 0 && (
          <p className="flex flex-wrap gap-1.5">
            {tags.map((s) => (
              <span key={s} className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[0.78rem] font-semibold text-gold-ink">
                {s}
              </span>
            ))}
          </p>
        )}
      </>
    );
  },
};

export const PARTNERS = {
  section: "partners",
  head: "partners-head",
  title: "pt.title",
  sub: "pt.sub",
  note: "pt.note",
  add: "pt.add",
  empty: "pt.empty",
  grid: "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4",
  headFields: [
    { k: "title", type: "bi", label: "ld.f.title", req: true, max: 80 },
    { k: "lead", type: "bi", label: "ld.f.lead", area: true, rows: 2, max: 240 },
  ],
  nameOf: (x) => L(x.name),
  blank: () => ({ name: { en: "", ar: "" }, type: PARTNER_TYPES[0], logo: "", url: "" }),
  fields: [
    { k: "name", type: "bi", label: "pt.f.name", req: true, max: 60 },
    { k: "type", type: "select", label: "pt.f.type", opts: opts("partner", PARTNER_TYPES) },
    { k: "url", type: "url", label: "gc.f.url", max: 200 },
    { k: "logo", type: "picture", label: "gc.f.logo", logo: true, hint: "pt.f.logoHint" },
  ],
  card: (x, i, t) => (
    <>
      <Logo src={x.logo} name={L(x.name)} />
      <p className={kicker}>{t(`opts.partner.${x.type}`)}</p>
      <h3 className={cardTitle}>{L(x.name)}</h3>
      <LinkLine url={x.url} />
    </>
  ),
};

export const GALLERY = {
  section: "gallery",
  head: "gallery-head",
  title: "pv.title",
  sub: "pv.sub",
  note: "pv.note",
  add: "list.add",
  empty: "pv.empty",
  grid: "sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4",
  headFields: [
    { k: "eyebrow", type: "bi", label: "ld.f.eyebrow", req: true, max: 40 },
    { k: "title", type: "bi", label: "ld.f.title", req: true, max: 80 },
    { k: "hint", type: "bi", label: "pv.f.hint", max: 120 },
  ],
  nameOf: (x) => L(x.title),
  blank: () => ({ media: { type: "photo", src: "", url: "" }, title: { en: "", ar: "" }, album: ALBUMS[0] }),
  actions: (props) => <GalleryActions {...props} />,
  fields: [
    { k: "media.type", type: "select", label: "media.type", opts: (t) => [["photo", t("media.photo")], ["video", t("media.video")]] },
    { type: "custom", render: (p) => <VideoFromLibrary {...p} /> },
    { k: "album", type: "select", label: "pv.f.album", opts: opts("album", ALBUMS) },
    { k: "media.src", type: "picture", label: "media.picture", req: true },
    {
      k: "media.url",
      type: "url",
      label: "media.url",
      hint: "media.urlHint",
      max: 300,
      req: (d) => d.media?.type === "video",
      check: (v) => (/^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(v) ? "" : "media.urlHint"),
    },
    { k: "title", type: "bi", label: "pv.f.title", req: true, max: 90 },
  ],
  filter: (x, f) => (!f.type || f.type === "all" || x.data.media?.type === f.type) && (!f.album || x.data.album === f.album),
  tools: ({ items, filters, setFilters, t }) => {
    const count = (type) => items.filter((x) => type === "all" || x.data.media?.type === type).length;
    return (
      <div className="flex flex-wrap items-center gap-3">
        <StatusTabs
          label={t("media.type")}
          value={filters.type ?? "all"}
          onChange={(type) => setFilters((f) => ({ ...f, type }))}
          options={["all", "photo", "video"].map((k) => ({ value: k, label: `${k === "all" ? t("list.allTypes") : t(`media.${k}`)} · ${count(k)}` }))}
        />
        <div className="flex-1" />
        <Select value={filters.album ?? ""} onChange={(e) => setFilters((f) => ({ ...f, album: e.target.value }))} aria-label={t("pv.f.album")} className="h-10 w-auto">
          <option value="">{t("pv.albumAll")}</option>
          {ALBUMS.map((a) => (
            <option key={a} value={a}>
              {t(`opts.album.${a}`)}
            </option>
          ))}
        </Select>
      </div>
    );
  },
  card: (x, i, t) => (
    <>
      <span className="relative -mx-[18px] -mt-[18px] mb-1 block aspect-[4/3] overflow-hidden bg-surface-3">
        {pictureUrl(x.media?.thumb || x.media?.src) && (
          // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded picture
          <img src={pictureUrl(x.media.thumb || x.media.src)} alt="" loading="lazy" className="size-full object-cover" />
        )}
        {x.media?.type === "video" && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-12 place-items-center rounded-full bg-black/55 text-white">
              <Play className="size-5" aria-hidden />
            </span>
          </span>
        )}
      </span>
      <p className={kicker}>{t(`opts.album.${x.album}`)}</p>
      <h3 className="text-[0.98rem] font-semibold text-ink">{L(x.title)}</h3>
    </>
  ),
};

/** Photos and Videos' add buttons: photos chosen from the Saved Gallery (several at once), or a video */
function GalleryActions({ items, filters, setEditing, disabled }) {
  const t = useTranslations("siteContent");
  const errorMessage = useErrorMessage();
  const create = useItemChange("gallery", (data) => siteContentService.createItem("gallery", { data, isVisible: true }));
  const album = filters.album || ALBUMS[0];
  const addPhotos = async (picked) => {
    let n = 0;
    for (const m of picked) {
      // Captioned with the photo's description (the other language's when one is empty)
      const en = m.altEn || m.altAr || m.fileName;
      const ar = m.altAr || m.altEn || m.fileName;
      try {
        await create.mutateAsync({ media: { type: "photo", src: m.src, ...(m.thumb !== m.src && { thumb: m.thumb }) }, title: { en: en.slice(0, 90), ar: ar.slice(0, 90) }, album });
        n++;
      } catch (e) {
        toast.error(errorMessage(e));
        break;
      }
    }
    if (n) toast.success(t("pv.added", { n }));
  };
  return (
    <>
      <Button variant="secondary" disabled={disabled} onClick={() => setEditing({ data: { media: { type: "video", src: "", url: "" }, title: { en: "", ar: "" }, album }, isVisible: true })}>
        <Play aria-hidden />
        {t("pv.addVideo")}
      </Button>
      <LibraryButton
        multiple
        size="md"
        variant="primary"
        disabled={disabled || create.isPending}
        label={t("pv.addPhotos")}
        taken={items.map((x) => x.data.media?.src)}
        onPick={addPhotos}
      />
    </>
  );
}

/** In a video item: take a video link (with its cover and title) from the Saved Gallery, or paste one below */
function VideoFromLibrary({ data, onChange }) {
  const t = useTranslations("siteContent");
  if (data.media?.type !== "video") return null;
  return (
    <div className="border-line bg-surface-2 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border px-4 py-3">
      <p className="text-ink-2 text-[0.88rem]">{t("pv.videoIntro")}</p>
      <LibraryButton
        kind="video"
        onPick={([m]) => {
          if (!m) return;
          onChange("media.url", m.url);
          if (m.src) onChange("media.src", m.src, { thumb: m.thumb });
          if (!data.title?.en && !data.title?.ar) onChange("title", { en: m.altEn, ar: m.altAr });
        }}
      />
    </div>
  );
}
