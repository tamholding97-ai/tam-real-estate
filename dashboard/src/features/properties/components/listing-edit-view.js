"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  ImagePlus,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Field } from "@/components/ui/field";
import { Input, Select, controlClass } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { StatusTabs } from "@/components/ui/status-tabs";
import { Switch } from "@/components/ui/switch";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { LibraryButton } from "@/features/media/components/media-picker";
import { attachmentsService } from "@/services/attachments.service";
import { useDeleteListing, useListing, useUpdateListing } from "../hooks/use-properties";
import { SiteCard, missingForWebsite } from "./site-card";
import { RecordStamp } from "@/components/ui/record-stamp";
import { useChoices } from "@/features/lists/hooks/use-lists";

// The highlight icons (as on the website). Locations, types and amenities are drop-down lists.
const ICONS = [
  "bed",
  "wave",
  "ball",
  "bag",
  "car",
  "shield",
  "bldg",
  "ruler",
  "height",
  "layers",
  "fan",
  "users",
  "pin",
  "key",
  "phone",
];
const MAX_PHOTOS = 30;
const textarea = cn(controlClass, "h-auto min-h-24 py-2 leading-relaxed");

const TEXT_FIELDS = [
  "nameEn",
  "nameAr",
  "subEn",
  "subAr",
  "areaEn",
  "areaAr",
  "descriptionEn",
  "descriptionAr",
  "priceNoteEn",
  "priceNoteAr",
  "unitLabelEn",
  "unitLabelAr",
  "sizeEn",
  "sizeAr",
];
const NUMBER_FIELDS = ["rentFrom", "buyFrom", "bedsMin", "bedsMax", "unitsCount"];

/** The form's values from the saved listing (numbers as text while editing). */
function formOf(l) {
  const v = {
    isVisible: l.isVisible,
    isExclusive: l.isExclusive,
    projectId: l.projectId ?? "",
    location: l.location,
  };
  for (const k of TEXT_FIELDS) v[k] = l[k];
  for (const k of NUMBER_FIELDS) v[k] = l[k] == null ? "" : String(l[k]);
  v.types = l.types;
  v.purposes = l.purposes;
  v.amenities = l.amenities;
  v.features = l.features.map((f) => ({ ...f }));
  v.photos = l.photos.map((p) => ({ src: p.src, thumb: p.thumb, preview: p.previewThumb }));
  return v;
}

/** A property on the website: everything on its card and page. Saved changes are live at once. */
export function ListingEditView({ id }) {
  const t = useTranslations("listings");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const { data, isPending, isError, error, refetch } = useListing(id);
  const save = useUpdateListing();
  const remove = useDeleteListing();
  const [confirm, confirmDialog] = useConfirm();
  const [v, setV] = useState(null);
  const [formError, setFormError] = useState(null);
  const [uploading, setUploading] = useState(0);
  const fileInput = useRef(null);
  const locale = useLocale();
  // The drop-down lists' choices (those turned on, and any this property already has)
  const locations = useChoices("loc", data?.location);
  const types = useChoices("ptype", data?.types);
  const amenities = useChoices("amen", data?.amenities);
  // The preview's language (the website shows both)
  const [previewLang, setPreviewLang] = useState(locale === "ar" ? "ar" : "en");

  useEffect(() => {
    if (data) setV(formOf(data));
  }, [data]);

  const crumbs = [
    { label: t("title"), href: "/website/listings" },
    { label: data?.name ?? t("title") },
  ];
  if (isPending || (data && !v))
    return (
      <div className="grid h-64 place-items-center">
        <Spinner label={tc("loading")} />
      </div>
    );
  if (isError)
    return (
      <>
        <Breadcrumbs items={crumbs} label={tc("breadcrumb")} />
        <StateMessage
          icon={AlertCircle}
          title={error?.code === "LISTING_NOT_FOUND" ? t("notFound") : t("loadFailed")}
          description={error?.code === "LISTING_NOT_FOUND" ? undefined : errorMessage(error)}
          action={
            <Button
              variant="secondary"
              onClick={() =>
                error?.code === "LISTING_NOT_FOUND" ? router.push("/website/listings") : refetch()
              }
            >
              {error?.code === "LISTING_NOT_FOUND" ? t("back") : tc("retry")}
            </Button>
          }
        />
      </>
    );

  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));
  const toggle = (key, value) =>
    setV((s) => ({
      ...s,
      [key]: s[key].includes(value) ? s[key].filter((x) => x !== value) : [...s[key], value],
    }));
  const setFeature = (i, key, value) =>
    setV((s) => ({
      ...s,
      features: s.features.map((f, j) => (j === i ? { ...f, [key]: value } : f)),
    }));
  const moveIn = (key, i, step) =>
    setV((s) => {
      const list = [...s[key]];
      if (!list[i + step]) return s;
      [list[i], list[i + step]] = [list[i + step], list[i]];
      return { ...s, [key]: list };
    });
  const removeAt = (key, i) => setV((s) => ({ ...s, [key]: s[key].filter((_, j) => j !== i) }));
  const dirty = JSON.stringify(v) !== JSON.stringify(formOf(data));

  const upload = async (files) => {
    const list = [...files].slice(0, MAX_PHOTOS - v.photos.length);
    if (files.length > list.length) toast.error(t("photos.tooMany", { n: MAX_PHOTOS }));
    setUploading((n) => n + list.length);
    for (const file of list) {
      try {
        const saved = await attachmentsService.upload({
          ownerType: "listing",
          ownerId: data.id,
          purpose: "gallery",
          file,
        });
        const big = saved.urls.large ?? saved.urls.medium ?? saved.urls.small;
        const small = saved.urls.medium ?? saved.urls.small ?? big;
        setV((s) => ({ ...s, photos: [...s.photos, { src: big, thumb: small, preview: small }] }));
      } catch (err) {
        toast.error(`${file.name}: ${errorMessage(err)}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const submit = (e) => {
    e.preventDefault();
    setFormError(null);
    if (!v.nameEn.trim() || !v.nameAr.trim()) return setFormError(t("nameRequired"));
    if (!v.types.length) return setFormError(t("typesRequired"));
    if (!v.purposes.length) return setFormError(t("purposesRequired"));
    const numbers = Object.fromEntries(
      NUMBER_FIELDS.map((k) => [k, v[k].trim() === "" ? null : Number(v[k])]),
    );
    if (Object.values(numbers).some((n) => n != null && (!Number.isInteger(n) || n < 0)))
      return setFormError(t("numbers"));
    if (numbers.bedsMin != null && numbers.bedsMax != null && numbers.bedsMax < numbers.bedsMin)
      return setFormError(t("bedsOrder"));
    if (v.features.some((f) => !f.en.trim() !== !f.ar.trim())) return setFormError(t("featureText"));
    // Shown on the website: the checklist must be complete (the API checks it too)
    if (v.isVisible && Object.values(missingForWebsite(v)).some(Boolean)) return setFormError(t("incomplete"));
    const payload = {
      id: data.id,
      isVisible: v.isVisible,
      isExclusive: v.isExclusive,
      projectId: v.projectId || null,
      location: v.location,
      types: v.types,
      purposes: v.purposes,
      amenities: v.amenities,
      ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, v[k].trim()])),
      ...numbers,
      // Highlights left empty in both languages are dropped
      features: v.features.filter((f) => f.en.trim() || f.ar.trim()).map((f) => ({ icon: f.icon, en: f.en.trim(), ar: f.ar.trim() })),
      photos: v.photos.map((p) => ({ src: p.src, thumb: p.thumb })),
    };
    save.mutate(payload, {
      onSuccess: () => toast.success(t("saved")),
      onError: (err) => setFormError(errorMessage(err)),
    });
  };

  const del = async () => {
    if (
      !(await confirm({
        title: t("deleteTitle", { name: data.name }),
        description: t("deleteText"),
        confirmLabel: t("delete"),
      }))
    )
      return;
    remove.mutate(data.id, {
      onSuccess: () => {
        toast.success(t("deleted", { name: data.name }));
        router.push("/website/listings");
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  const pair = (key, label, { multi = false, max = 120, rows = 6, hint } = {}) => (
    <div className="grid gap-4 sm:grid-cols-2">
      {["En", "Ar"].map((lang) => {
        const id = `ls-${key}-${lang}`;
        const props = {
          id,
          dir: lang === "Ar" ? "rtl" : "ltr",
          lang: lang === "Ar" ? "ar" : "en",
          maxLength: max,
          value: v[`${key}${lang}`],
          onChange: set(`${key}${lang}`),
        };
        return (
          <Field
            key={lang}
            label={`${label} · ${t(`lang.${lang}`)}`}
            htmlFor={id}
            hint={lang === "En" ? hint : undefined}
          >
            {multi ? (
              <textarea rows={rows} className={textarea} {...props} />
            ) : (
              <Input {...props} />
            )}
          </Field>
        );
      })}
    </div>
  );
  const numberField = (key, label, hint, step = 1) => (
    <Field label={label} htmlFor={`ls-${key}`} hint={hint}>
      <Input
        id={`ls-${key}`}
        type="number"
        min={0}
        step={step}
        dir="ltr"
        value={v[key]}
        onChange={set(key)}
      />
    </Field>
  );
  const checks = (key, options, label) => (
    <fieldset>
      <legend className="text-ink mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {options.map(([value, text]) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-[var(--color-brand)]"
              checked={v[key].includes(value)}
              onChange={() => toggle(key, value)}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );

  const missing = missingForWebsite(v);

  return (
    <>
      <header className="mb-6 pt-3">
        <Link href="/website/listings" className="group inline-flex items-center gap-[7px] py-1 text-[0.84rem] font-semibold text-accent">
          <ArrowLeft className="size-[15px] transition-transform group-hover:-translate-x-[3px] rtl:-scale-x-100 rtl:group-hover:translate-x-[3px]" aria-hidden />
          {t("backList")}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[clamp(1.8rem,1.3rem+1.4vw,2.5rem)] leading-[1.1] text-ink">{(locale === "ar" ? v.nameAr : v.nameEn) || data.name}</h1>
          <Badge tone={data.isVisible ? "success" : "neutral"} dot>
            {t(data.isVisible ? "published" : "hidden")}
          </Badge>
        </div>
        <p className="mt-2 text-ink-2">
          {t("editText")}{" "}
          <code dir="ltr" className="rounded-md bg-surface-3 px-1.5 py-0.5 text-[0.82rem]">
            /property/{data.slug}
          </code>
        </p>
      </header>

      <form onSubmit={submit} noValidate className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Section title={t("sectionsNew.basics")} text={t("sectionsNew.basicsText")}>
            {pair("name", t("fields.name"))}
            {pair("sub", t("fields.sub"), { hint: t("fields.subHint") })}
            {pair("area", t("fields.area"))}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("fields.location")} htmlFor="ls-location">
                <Select id="ls-location" value={v.location} onChange={set("location")}>
                  {locations.map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("fields.project")} htmlFor="ls-project" hint={t("fields.projectHint")}>
                <Select id="ls-project" value={v.projectId} onChange={set("projectId")}>
                  <option value="">{t("fields.noProject")}</option>
                  {data.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {checks("types", types, t("fields.types"))}
          </Section>

          <Section title={t("sectionsNew.price")} text={t("sections.priceText")}>
            {checks("purposes", ["rent", "buy"].map((p) => [p, t(`purposes.${p}`)]), t("fields.purposes"))}
            <div className="grid gap-4 sm:grid-cols-2">
              {v.purposes.includes("rent") && numberField("rentFrom", t("fields.rentFrom"), t("fields.rentFromHint"), 100)}
              {v.purposes.includes("buy") && numberField("buyFrom", t("fields.buyFrom"), t("fields.buyFromHint"), 1000)}
            </div>
            {pair("priceNote", t("fields.priceNote"), { hint: t("fields.priceNoteHint") })}
            <ToggleRow label={t("fields.exclusive")} hint={t("fields.exclusiveHint")} checked={v.isExclusive} onChange={(isExclusive) => setV((s) => ({ ...s, isExclusive }))} />
          </Section>

          <Section title={t("sectionsNew.details")}>
            <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
              {numberField("bedsMin", t("fields.bedsMin"))}
              {numberField("bedsMax", t("fields.bedsMax"))}
              {numberField("unitsCount", t("fields.units"))}
            </div>
            {pair("unitLabel", t("fields.unitLabel"), { max: 60, hint: t("fields.unitLabelHint") })}
            {pair("size", t("fields.size"), { max: 60, hint: t("fields.sizeHint") })}
          </Section>

          <Section title={t("sectionsNew.description")} text={t("sectionsNew.descriptionText")}>
            {pair("description", t("fields.description"), { multi: true, max: 4000 })}
          </Section>

          <Section
            title={t("sections.features")}
            text={t("sections.featuresText")}
            action={
              v.features.length < 20 && (
                <Button variant="secondary" size="sm" onClick={() => setV((s) => ({ ...s, features: [...s.features, { icon: "key", en: "", ar: "" }] }))}>
                  <Plus aria-hidden />
                  {t("addFeature")}
                </Button>
              )
            }
          >
            {v.features.map((f, i) => (
              <div key={i} className={cn("flex flex-col gap-3 rounded-2xl border border-line bg-surface-2 p-3", !f.en.trim() !== !f.ar.trim() && "border-danger/50")}>
                <div className="flex items-center gap-2">
                  <span className="font-display w-5 text-center text-muted" aria-hidden>
                    {i + 1}
                  </span>
                  <Select className="h-10 w-44" value={f.icon} onChange={(e) => setFeature(i, "icon", e.target.value)} aria-label={`${t("fields.feature")} ${i + 1} · ${t("fields.icon")}`}>
                    {ICONS.map((k) => (
                      <option key={k} value={k}>
                        {t(`icons.${k}`)}
                      </option>
                    ))}
                  </Select>
                  <span className="ms-auto flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => moveIn("features", i, -1)} disabled={i === 0} aria-label={t("moveUp")}>
                      <ArrowUp />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => moveIn("features", i, 1)} disabled={i === v.features.length - 1} aria-label={t("moveDown")}>
                      <ArrowDown />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-danger hover:bg-danger-soft" onClick={() => removeAt("features", i)} aria-label={t("removeFeature")}>
                      <Trash2 />
                    </Button>
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input dir="ltr" maxLength={300} value={f.en} onChange={(e) => setFeature(i, "en", e.target.value)} aria-label={`${t("fields.feature")} ${i + 1} · ${t("lang.En")}`} />
                  <Input dir="rtl" lang="ar" maxLength={300} value={f.ar} onChange={(e) => setFeature(i, "ar", e.target.value)} aria-label={`${t("fields.feature")} ${i + 1} · ${t("lang.Ar")}`} />
                </div>
              </div>
            ))}
          </Section>

          <Section title={t("sectionsNew.amenities")} text={t("sectionsNew.amenitiesText")}>
            {checks("amenities", amenities, t("fields.amenities"))}
          </Section>

          <Section title={t("sections.photos")} text={t("sections.photosText")}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {v.photos.map((p, i) => (
                <div key={`${p.src}-${i}`} className="group relative overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo */}
                  <img src={p.preview} alt="" className="aspect-[4/3] w-full object-cover" />
                  {i === 0 && (
                    <Badge tone="brand" className="absolute start-2 top-2 bg-white/90">
                      {t("photos.card")}
                    </Badge>
                  )}
                  <span className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-surface/95 p-1">
                    <Button variant="ghost" size="icon" onClick={() => moveIn("photos", i, -1)} disabled={i === 0} aria-label={t("photos.earlier", { n: i + 1 })}>
                      <ArrowUp className="-rotate-90 rtl:rotate-90" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => moveIn("photos", i, 1)} disabled={i === v.photos.length - 1} aria-label={t("photos.later", { n: i + 1 })}>
                      <ArrowDown className="-rotate-90 rtl:rotate-90" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-danger hover:bg-danger-soft" onClick={() => removeAt("photos", i)} aria-label={t("photos.remove", { n: i + 1 })}>
                      <Trash2 />
                    </Button>
                  </span>
                </div>
              ))}
              {v.photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    upload(e.dataTransfer.files);
                  }}
                  className="grid aspect-[4/3] place-items-center rounded-xl border border-dashed border-line-2 text-sm text-muted hover:border-brand hover:text-brand"
                >
                  {uploading > 0 ? (
                    <Spinner label={t("photos.uploading", { n: uploading })} />
                  ) : (
                    <span className="flex flex-col items-center gap-1">
                      <ImagePlus className="size-5" aria-hidden />
                      {t("photos.add")}
                    </span>
                  )}
                </button>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
                multiple
                hidden
                onChange={(e) => {
                  upload(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>
            {v.photos.length < MAX_PHOTOS && (
              <div>
                <LibraryButton
                  multiple
                  taken={v.photos.map((p) => p.src)}
                  onPick={(picked) =>
                    setV((s) => ({
                      ...s,
                      photos: [...s.photos, ...picked.map((m) => ({ src: m.src, thumb: m.thumb, preview: m.previewThumb }))].slice(0, MAX_PHOTOS),
                    }))
                  }
                />
              </div>
            )}
          </Section>

          <Section title={t("sectionsNew.publish")}>
            <ToggleRow label={t("fields.visible")} hint={t("fields.visibleHint")} checked={v.isVisible} onChange={(isVisible) => setV((s) => ({ ...s, isVisible }))} />
            <div className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2">
              <code dir="ltr" className="min-w-0 flex-1 truncate text-[13px]">
                {data.url}
              </code>
              <Button variant="ghost" size="icon" onClick={() => navigator.clipboard.writeText(data.url).then(() => toast.success(t("copied")))} aria-label={t("copyLink")}>
                <Copy />
              </Button>
              <a href={data.url} target="_blank" rel="noopener" className="grid size-9 place-items-center rounded-lg text-muted hover:text-brand" aria-label={t("openPage")}>
                <ExternalLink className="size-4" aria-hidden />
              </a>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-[12px] text-muted">{t("viewingsLabel")}</dt>
                <dd className="text-lg font-semibold tabular-nums text-ink">{data.requests.viewings}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">{t("enquiriesLabel")}</dt>
                <dd className="text-lg font-semibold tabular-nums text-ink">{data.requests.enquiries}</dd>
              </div>
            </dl>
            <div>
              <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-soft" onClick={del} loading={remove.isPending}>
                <Trash2 aria-hidden />
                {t("delete")}
              </Button>
            </div>
          </Section>

          {/* Stays at the bottom of the screen while editing */}
          <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-[var(--shadow-float)] backdrop-blur">
            <div>
              <p className={cn("text-[0.9rem]", dirty ? "font-semibold text-warning" : "text-muted")}>{dirty ? t("unsaved") : t("clean")}</p>
              <RecordStamp stamp={data?.stamp} className="mt-0.5" />
            </div>
            {formError && (
              <p role="alert" className="w-full text-[0.88rem] text-danger sm:order-last">
                {formError}
              </p>
            )}
            <div className="flex gap-2">
              {dirty && (
                <Button variant="secondary" size="sm" onClick={() => setV(formOf(data))}>
                  {tc("discard")}
                </Button>
              )}
              <Button type="submit" size="sm" loading={save.isPending} disabled={!dirty || uploading > 0}>
                <Check aria-hidden />
                {t("saveProperty")}
              </Button>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-5 xl:sticky xl:top-5">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <span className="caps !text-[0.72rem] font-bold text-muted [html[lang=ar]_&]:!text-[0.84rem]">{t("preview")}</span>
              <StatusTabs
                label={t("preview")}
                value={previewLang}
                onChange={setPreviewLang}
                options={[
                  { value: "en", label: t("lang.En") },
                  { value: "ar", label: t("lang.Ar") },
                ]}
              />
            </div>
            {/* The website's ice background behind its card */}
            <div className="bg-[#e7f0f5] p-5">
              <SiteCard l={v} lang={previewLang} />
            </div>
          </Panel>
          <Panel className="p-5">
            <h2 className="caps mb-3 !text-[0.74rem] font-bold text-muted [html[lang=ar]_&]:!text-[0.88rem]">{t("checks")}</h2>
            <ul className="grid gap-2">
              {Object.keys(missing).map((k) => (
                <li key={k} className="flex items-center gap-2.5 text-[0.92rem]">
                  {missing[k] ? <XCircle className="size-[18px] shrink-0 text-danger" aria-hidden /> : <CheckCircle2 className="size-[18px] shrink-0 text-success" aria-hidden />}
                  <span className={missing[k] ? "text-ink" : "text-muted"}>
                    {t(`checklist.${k}`)}
                    <span className="sr-only">: {missing[k] ? "✗" : "✓"}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </form>
      {confirmDialog}
    </>
  );
}

/** One part of the editor: a titled card */
function Section({ title, text, action, children }) {
  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3 px-[22px] pt-5 max-sm:px-4">
        <div>
          <h2 className="font-display text-[1.2rem] leading-tight text-ink [html[lang=ar]_&]:font-semibold">{title}</h2>
          {text && <p className="mt-1 text-[0.88rem] text-muted">{text}</p>}
        </div>
        {action}
      </div>
      <div className="flex flex-col gap-4 px-[22px] pb-[22px] pt-4 max-sm:px-4">{children}</div>
    </Panel>
  );
}

/** A switch with its label and explanation */
function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-[13px] text-muted">{hint}</p>
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
