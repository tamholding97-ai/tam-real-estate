"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/control-class";
import { Field } from "@/components/ui/field";
import { ImagePicker } from "@/components/ui/image-picker";
import { LibraryButton } from "@/features/media/components/media-picker";
import { Input, Select } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { Switch } from "@/components/ui/switch";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link, useRouter } from "@/i18n/navigation";
import { WEBSITE_URL } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { attachmentsService } from "@/services/attachments.service";
import { useChoices } from "@/features/lists/hooks/use-lists";
import { RecordStamp } from "@/components/ui/record-stamp";
import { useArticle, useCreateArticle, useUpdateArticle } from "../hooks/use-articles";

const TEXTS = ["titleEn", "titleAr", "excerptEn", "excerptAr", "bodyEn", "bodyAr"];
const textarea = cn(controlClass, "h-auto py-2 leading-relaxed");
const BLANK = { category: "projects", titleEn: "", titleAr: "", excerptEn: "", excerptAr: "", bodyEn: "", bodyAr: "", readMinutes: "3", isVisible: true, isFeatured: false };

const formOf = (a) => ({ ...Object.fromEntries(TEXTS.map((k) => [k, a[k]])), category: a.category, readMinutes: String(a.readMinutes), isVisible: a.isVisible, isFeatured: a.isFeatured });

/** The body as the website shows it: "## " lines are headings, blank lines split paragraphs */
function ArticlePreview({ text, lang }) {
  const blocks = text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return (
    <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="grid gap-3 rounded-2xl border border-line bg-surface-2 p-4 text-[0.95rem] leading-relaxed text-ink">
      {blocks.map((b, i) => {
        const [first, ...rest] = b.split("\n");
        const heading = /^##\s*/.test(first) ? first.replace(/^##\s*/, "") : null;
        const lines = heading ? rest : [first, ...rest];
        return (
          <div key={i} className="grid gap-1.5">
            {heading && <h3 className="font-display text-[1.15rem] text-ink [html[lang=ar]_&]:font-semibold">{heading}</h3>}
            {lines.length > 0 && <p className="whitespace-pre-line">{lines.join("\n")}</p>}
          </div>
        );
      })}
    </div>
  );
}

/** A blog article: texts in both languages with a preview, category, read time, cover, featured and shown. */
export function ArticleEditView({ id }) {
  const t = useTranslations("blog");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const { data, isPending, isError, error, refetch } = useArticle(id);
  const create = useCreateArticle();
  const update = useUpdateArticle();
  const [v, setV] = useState(id ? null : BLANK);
  const [cover, setCover] = useState({});
  const [preview, setPreview] = useState({ en: false, ar: false });
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  // The "Article categories" drop-down list (those turned on, and the article's own)
  const categories = useChoices("cat", data?.category);
  useEffect(() => {
    // A new article starts with the first category when its usual one isn't offered
    if (v && categories.length && !categories.some(([c]) => c === v.category)) setV((s) => ({ ...s, category: categories[0][0] }));
  }, [categories, v]);

  useEffect(() => {
    if (data) setV(formOf(data));
  }, [data]);

  if (id && (isPending || (data && !v)))
    return (
      <div className="grid h-64 place-items-center">
        <Spinner label={tc("loading")} />
      </div>
    );
  if (id && isError)
    return (
      <StateMessage
        icon={AlertCircle}
        title={error?.code === "ARTICLE_NOT_FOUND" ? t("notFound") : t("loadFailed")}
        description={error?.code === "ARTICLE_NOT_FOUND" ? undefined : errorMessage(error)}
        action={
          <Button variant="secondary" onClick={() => (error?.code === "ARTICLE_NOT_FOUND" ? router.push("/articles") : refetch())}>
            {error?.code === "ARTICLE_NOT_FOUND" ? t("back") : tc("retry")}
          </Button>
        }
      />
    );

  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));
  const dirty = Boolean(cover.file || cover.pick || cover.remove) || JSON.stringify(v) !== JSON.stringify(data ? formOf(data) : BLANK);

  const submit = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (TEXTS.some((k) => !v[k].trim())) return setFormError(t("required"));
    const payload = { ...Object.fromEntries(TEXTS.map((k) => [k, v[k].trim()])), category: v.category, readMinutes: Math.min(60, Math.max(1, Number(v.readMinutes) || 1)), isVisible: v.isVisible, isFeatured: v.isFeatured };
    setSaving(true);
    try {
      let saved = id ? await update.mutateAsync({ id, ...payload }) : await create.mutateAsync(payload);
      // The cover: uploaded once the article exists, its address kept on the article
      if (cover.file) {
        const pic = await attachmentsService.upload({ ownerType: "article", ownerId: saved.id, purpose: "cover", file: cover.file });
        saved = await update.mutateAsync({ id: saved.id, cover: pic.urls.large ?? pic.urls.medium ?? pic.urls.small });
      } else if (cover.pick) {
        saved = await update.mutateAsync({ id: saved.id, cover: cover.pick.src });
      } else if (cover.remove) saved = await update.mutateAsync({ id: saved.id, cover: "" });
      setCover({});
      toast.success(t(id ? "saved" : "added"));
      if (!id) router.replace(`/articles/${saved.id}`);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const pair = (key, label, { multi = false, max, rows = 3, hint } = {}) => (
    <div className="grid gap-4 sm:grid-cols-2">
      {["En", "Ar"].map((lang) => {
        const fieldId = `ar-${key}-${lang}`;
        const props = { id: fieldId, dir: lang === "Ar" ? "rtl" : "ltr", lang: lang === "Ar" ? "ar" : "en", maxLength: max, value: v[`${key}${lang}`], onChange: set(`${key}${lang}`) };
        return (
          <Field key={lang} label={`${label} · ${t(`f.${lang.toLowerCase()}`)}`} htmlFor={fieldId} hint={lang === "En" ? hint : undefined}>
            {multi ? <textarea rows={rows} className={textarea} {...props} /> : <Input {...props} />}
          </Field>
        );
      })}
    </div>
  );

  return (
    <>
      <header className="mb-6 pt-3">
        <Link href="/articles" className="group inline-flex items-center gap-[7px] py-1 text-[0.84rem] font-semibold text-accent">
          <ArrowLeft className="size-[15px] transition-transform group-hover:-translate-x-[3px] rtl:-scale-x-100 rtl:group-hover:translate-x-[3px]" aria-hidden />
          {t("back")}
        </Link>
        <h1 className="font-display mt-2 text-[clamp(1.8rem,1.3rem+1.4vw,2.5rem)] leading-[1.1] text-ink">{data?.title || v.titleEn || t("new")}</h1>
      </header>

      <form onSubmit={submit} noValidate className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Panel className="flex flex-col gap-4 p-[22px] max-sm:p-4">
            {pair("title", t("f.title"), { max: 120 })}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("f.category")} htmlFor="ar-category">
                <Select id="ar-category" value={v.category} onChange={set("category")}>
                  {categories.map(([c, label]) => (
                    <option key={c} value={c}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("f.read")} htmlFor="ar-read" hint={t("readMin", { n: Number(v.readMinutes) || 1 })}>
                <Input id="ar-read" type="number" min={1} max={60} dir="ltr" value={v.readMinutes} onChange={set("readMinutes")} />
              </Field>
            </div>
            {pair("excerpt", t("f.excerpt"), { multi: true, max: 300, hint: t("f.excerptHint") })}
          </Panel>

          <Panel className="flex flex-col gap-4 p-[22px] max-sm:p-4">
            <div>
              <h2 className="font-display text-[1.2rem] text-ink [html[lang=ar]_&]:font-semibold">{t("f.body")}</h2>
              <p className="mt-1 text-[0.88rem] text-muted">{t("f.bodyHint")}</p>
            </div>
            {["en", "ar"].map((lang) => {
              const key = lang === "ar" ? "bodyAr" : "bodyEn";
              return (
                <div key={lang} className="grid gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor={`ar-${key}`} className="caps !text-[0.74rem] font-bold text-ink-2 [html[lang=ar]_&]:!text-[0.86rem]">
                      {t("f.body")} · {t(`f.${lang}`)}
                    </label>
                    <Button size="sm" variant="ghost" onClick={() => setPreview((p) => ({ ...p, [lang]: !p[lang] }))} aria-pressed={preview[lang]}>
                      {preview[lang] ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                      {t(preview[lang] ? "f.hidePreview" : "f.preview")}
                    </Button>
                  </div>
                  <textarea id={`ar-${key}`} rows={12} maxLength={12000} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} value={v[key]} onChange={set(key)} className={textarea} />
                  {preview[lang] && <ArticlePreview text={v[key]} lang={lang} />}
                </div>
              );
            })}
          </Panel>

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
              {dirty && data && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setV(formOf(data));
                    setCover({});
                  }}
                >
                  {tc("discard")}
                </Button>
              )}
              <Button type="submit" size="sm" loading={saving} disabled={!dirty}>
                <Check aria-hidden />
                {t("save")}
              </Button>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-5 xl:sticky xl:top-5">
          <Panel className="flex flex-col gap-4 p-5">
            <ImagePicker
              label={t("f.cover")}
              hint={t("f.coverHint")}
              current={data?.coverPreview ? { urls: { medium: data.coverPreview } } : null}
              value={cover}
              onChange={setCover}
              actions={<LibraryButton onPick={([m]) => m && setCover({ pick: { src: m.src, preview: m.previewThumb } })} />}
              aspect="aspect-[16/10]"
              width="w-full"
            />
            <ToggleRow label={t("f.featuredLabel")} hint={t("f.featuredHint")} checked={v.isFeatured} onChange={(isFeatured) => setV((s) => ({ ...s, isFeatured }))} />
            <ToggleRow label={t("f.visible")} hint={t("f.visibleHint")} checked={v.isVisible} onChange={(isVisible) => setV((s) => ({ ...s, isVisible }))} />
            {data && (
              <div className="grid gap-1">
                <span className="caps !text-[0.72rem] font-bold text-muted [html[lang=ar]_&]:!text-[0.84rem]">{t("f.address")}</span>
                <a href={new URL(`/blog/${data.slug}`, WEBSITE_URL).toString()} target="_blank" rel="noopener" dir="ltr" className="truncate text-[0.88rem] text-accent hover:underline">
                  /blog/{data.slug}
                </a>
              </div>
            )}
          </Panel>
        </aside>
      </form>
    </>
  );
}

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
