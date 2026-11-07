"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/control-class";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useErrorMessage } from "@/hooks/use-error-message";
import { cn } from "@/lib/cn";
import { attachmentsService } from "@/services/attachments.service";
import { useChoices } from "@/features/lists/hooks/use-lists";
import { LibraryButton } from "@/features/media/components/media-picker";
import { WEBSITE_URL } from "@/lib/brand";

// The website sections' form engine (the prototype's website-forms.js): a field definition says what to
// draw and check; values are read and written by path ("stats.0.label").
//   { k, type: bi | text | email | tel | url | num | select | toggle | picture | rows | hours | custom,
//     label, hint, req (true or (data) => bool), max, area, rows, opts: (t) => [[value, label]], list (a drop-down list's key, for a select),
//     check: (value) => message key, ltr, full, fields / blank / title / add / item / min (rows), dark, logo (picture) }
// Labels and hints are keys under siteContent in the messages.

const textarea = cn(controlClass, "h-auto py-2 leading-relaxed");

export const parsePath = (path) => String(path).split(".").map((k) => (/^\d+$/.test(k) ? Number(k) : k));
export function getAt(o, path) {
  for (const k of parsePath(path)) {
    if (o == null) return undefined;
    o = o[k];
  }
  return o;
}
/** A copy of `o` with `value` at `path` (the copies along the path only) */
export function setAt(o, path, value) {
  const [k, ...rest] = parsePath(path);
  const copy = Array.isArray(o) ? [...o] : { ...o };
  copy[k] = rest.length ? setAt(o?.[k] ?? (typeof rest[0] === "number" ? [] : {}), rest.join("."), value) : value;
  return copy;
}

/** A website photo (/img/…) or an uploaded picture's address, as the dashboard can show it */
export const pictureUrl = (src) => (!src ? null : /^https?:/.test(src) ? src : new URL(src, WEBSITE_URL).toString());

const blank = (v) => v == null || String(v).trim() === "";

/** Checks `data` against the fields; returns { path: message } (texts already translated) */
export function validate(fields, data, t, base = "") {
  const errs = {};
  for (const f of fields) {
    if (!f.k) continue;
    const path = base ? `${base}.${f.k}` : f.k;
    const v = getAt(data, path);
    const required = typeof f.req === "function" ? f.req(data) : f.req;
    if (f.type === "bi") {
      if (required && (blank(v?.en) || blank(v?.ar))) errs[path] = t("requiredBoth");
    } else if (f.type === "rows") {
      const rows = v ?? [];
      if (f.min && rows.length < f.min) errs[path] = t(f.minErr ?? "required");
      rows.forEach((_, i) => Object.assign(errs, validate(f.fields, data, t, `${path}.${i}`)));
    } else if (f.type === "toggle" || f.type === "hours" || f.type === "custom") {
      // Checked by their own rules (f.check on the whole value)
    } else if (required && blank(v)) errs[path] = t("required");
    else if (!blank(v) && f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errs[path] = t("email");
    else if (!blank(v) && f.type === "url" && !/^https:\/\/[^\s.]+\.[^\s]+$/.test(String(v).trim())) errs[path] = t("url");
    if (!errs[path] && f.check && (!blank(v) || f.type === "hours")) {
      const msg = f.check(v, data);
      if (msg) errs[path] = t(msg);
    }
  }
  return errs;
}

/** Draws `fields` for `data` (at `base`); `onChange(path, value)`; `ctx`: { ownerType, ownerId } for uploads */
export function FieldList({ fields, data, onChange, errs, base = "", ctx, idPrefix = "f" }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f, i) => {
        const path = f.k ? (base ? `${base}.${f.k}` : f.k) : `${base}#${i}`;
        const wide = f.full || ["bi", "rows", "hours", "picture", "custom"].includes(f.type) || f.area;
        return (
          <div key={path} className={cn(wide && "sm:col-span-2")}>
            <OneField f={f} path={path} value={f.k ? getAt(data, path) : undefined} data={data} onChange={onChange} errs={errs} ctx={ctx} id={`${idPrefix}-${path.replace(/[.#]/g, "-")}`} />
          </div>
        );
      })}
    </div>
  );
}

function OneField({ f, path, value, data, onChange, errs, ctx, id }) {
  const t = useTranslations("siteContent");
  const error = errs?.[path];
  const label = f.label && t(f.label);
  const hint = f.hint && t(f.hint);
  // extra: what else a chosen picture brings (its small copy, from the Saved Gallery)
  const set = (v, extra) => onChange(path, v, extra);

  switch (f.type) {
    case "bi":
      return <BiField f={f} id={id} label={label} hint={hint} error={error} value={value ?? { en: "", ar: "" }} onChange={set} />;
    case "toggle":
      return (
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-ink">{label}</p>
            {hint && <p className="text-[13px] text-muted">{hint}</p>}
          </div>
          <Switch checked={Boolean(value)} onChange={set} label={label} />
        </div>
      );
    case "select":
      if (f.list) return <ListSelectField f={f} id={id} label={label} hint={hint} error={error} value={value} onChange={set} />;
      return (
        <Field label={label} htmlFor={id} hint={hint} error={error}>
          <Select id={id} value={value ?? ""} onChange={(e) => set(e.target.value)}>
            {f.opts(t).map(([v, text]) => (
              <option key={v} value={v}>
                {text}
              </option>
            ))}
          </Select>
        </Field>
      );
    case "num":
      return (
        <Field label={label} htmlFor={id} hint={hint} error={error}>
          <Input
            id={id}
            inputMode="numeric"
            dir="ltr"
            maxLength={f.max}
            value={value ?? ""}
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "");
              set(f.str ? digits : digits === "" ? null : Number(digits));
            }}
          />
        </Field>
      );
    case "picture":
      return <PictureField f={f} id={id} label={label} hint={hint} error={error} value={value ?? ""} onChange={set} ctx={ctx} />;
    case "rows":
      return <RowsField f={f} path={path} label={label} hint={hint} error={error} rows={value ?? []} data={data} onChange={onChange} errs={errs} ctx={ctx} id={id} />;
    case "hours":
    case "custom":
      return f.render({ value, data, onChange, errs, path, id });
    default:
      return (
        <Field label={label} htmlFor={id} hint={hint} error={error}>
          <Input
            id={id}
            type={f.type === "email" ? "email" : f.type === "tel" ? "tel" : f.type === "url" ? "url" : "text"}
            dir={f.ltr || ["email", "tel", "url"].includes(f.type) ? "ltr" : undefined}
            maxLength={f.max}
            placeholder={f.ph}
            value={value ?? ""}
            aria-invalid={Boolean(error)}
            onChange={(e) => set(e.target.value)}
          />
        </Field>
      );
  }
}

/** English and Arabic side by side */
function BiField({ f, id, label, hint, error, value, onChange }) {
  const t = useTranslations("siteContent");
  return (
    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
      {["en", "ar"].map((lang) => {
        const props = {
          id: `${id}-${lang}`,
          dir: lang === "ar" ? "rtl" : "ltr",
          lang,
          maxLength: f.max,
          value: value?.[lang] ?? "",
          "aria-invalid": Boolean(error) && !String(value?.[lang] ?? "").trim(),
          onChange: (e) => onChange({ ...value, [lang]: e.target.value }),
        };
        return (
          <Field key={lang} label={`${label} · ${t(lang)}`} htmlFor={props.id} hint={lang === "en" ? hint : undefined} error={lang === "en" ? error : undefined}>
            {f.area ? <textarea rows={f.rows ?? 3} className={textarea} {...props} /> : <Input {...props} />}
          </Field>
        );
      })}
    </div>
  );
}

/** A select whose choices are a drop-down list's (those turned on, and the current one) */
function ListSelectField({ f, id, label, hint, error, value, onChange }) {
  const choices = useChoices(f.list, value);
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <Select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        {choices.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** A picture: the current one, choose one from the Saved Gallery, upload a new one (resized to WebP by the API), or remove it */
function PictureField({ f, id, label, hint, error, value, onChange, ctx }) {
  const t = useTranslations("siteContent");
  const errorMessage = useErrorMessage();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      // ctx.upload: a form's own way to keep a picture (the Saved Gallery's); otherwise the section's attachment
      if (ctx.upload) onChange(await ctx.upload(file));
      else {
        const pic = await attachmentsService.upload({ ownerType: ctx.ownerType, ownerId: ctx.ownerId, purpose: "picture", file });
        onChange(pic.urls.large ?? pic.urls.medium ?? pic.urls.small);
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const url = pictureUrl(value);
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <div className="flex flex-wrap items-center gap-4">
        <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl border border-line", f.logo ? "h-20 w-40 p-2" : "h-24 w-40", f.dark ? "bg-[#08324c]" : "bg-surface-2")}>
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded picture
            <img src={url} alt="" className={cn("max-h-full max-w-full", f.logo ? "object-contain" : "size-full object-cover")} />
          ) : (
            <span className="text-[0.82rem] text-muted">{t("picture.none")}</span>
          )}
        </span>
        <span className="flex flex-wrap gap-2">
          <LibraryButton onPick={([m]) => m && onChange(m.src, { thumb: m.thumb })} />
          <Button id={id} size="sm" variant="secondary" loading={busy} onClick={() => input.current?.click()} disabled={!ctx?.ownerId && !ctx?.upload}>
            <ImagePlus aria-hidden />
            {t(value ? "picture.change" : "picture.upload")}
          </Button>
          {value && !f.req && (
            <Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft" onClick={() => onChange("")}>
              <Trash2 aria-hidden />
              {t("picture.clear")}
            </Button>
          )}
        </span>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
          hidden
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </Field>
  );
}

/** Repeatable rows (stats, values, links): add, remove and move, each with its own fields */
function RowsField({ f, path, label, hint, error, rows, data, onChange, errs, ctx, id }) {
  const t = useTranslations("siteContent");
  const move = (i, step) => {
    const next = [...rows];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    onChange(path, next);
  };
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1">
        <span className="caps !text-[0.74rem] font-bold text-ink-2 [html[lang=ar]_&]:!text-[0.86rem]">{label}</span>
        {hint && <span className="mt-1 block text-[0.86rem] text-muted">{hint}</span>}
      </legend>
      {rows.map((row, i) => (
        <div key={i} data-row={f.k} className="grid gap-3 rounded-2xl border border-line bg-surface-2 p-3.5">
          <div className="flex items-center gap-2">
            <span className="font-display w-5 text-center text-muted" aria-hidden>
              {i + 1}
            </span>
            <b className="min-w-0 flex-1 truncate text-[0.92rem] font-semibold">{f.title?.(row, t) || t(f.item, { n: i + 1 })}</b>
            <Button variant="ghost" size="icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${t("moveUp")}: ${t(f.item, { n: i + 1 })}`}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`${t("moveDown")}: ${t(f.item, { n: i + 1 })}`}>
              <ArrowDown />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-danger hover:bg-danger-soft"
              onClick={() => onChange(path, rows.filter((_, j) => j !== i))}
              disabled={Boolean(f.min) && rows.length <= f.min}
              aria-label={`${t("remove")}: ${t(f.item, { n: i + 1 })}`}
            >
              <Trash2 />
            </Button>
          </div>
          <FieldList fields={f.fields} data={data} onChange={onChange} errs={errs} base={`${path}.${i}`} ctx={ctx} idPrefix={id} />
        </div>
      ))}
      {error && <p className="text-[0.86rem] text-danger">{error}</p>}
      {!f.noAddButton && (!f.max || rows.length < f.max) && (
        <div>
          <Button size="sm" variant="secondary" onClick={() => onChange(path, [...rows, f.blank()])}>
            <Plus aria-hidden />
            {t(f.add)}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
