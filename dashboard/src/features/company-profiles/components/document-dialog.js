"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/control-class";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { ImagePicker } from "@/components/ui/image-picker";
import { LibraryButton } from "@/features/media/components/media-picker";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useErrorMessage } from "@/hooks/use-error-message";
import { cn } from "@/lib/cn";
import { attachmentsService } from "@/services/attachments.service";
import { useCreateDocument, useUpdateDocument } from "../hooks/use-documents";
import { RecordStamp } from "@/components/ui/record-stamp";
import { FILE_ACCEPT, useFileSize } from "./document-parts";

const textarea = cn(controlClass, "h-auto min-h-[84px] py-2 leading-relaxed");
const PAIRS = [
  ["title", 90, false],
  ["short", 40, false],
  ["description", 300, true],
];

/** Add a document (with its file) or edit one's texts, cover and on/off. `doc` null: a new one. */
export function DocumentDialog({ doc, onClose }) {
  const t = useTranslations("companyProfiles");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const size = useFileSize();
  const create = useCreateDocument();
  const update = useUpdateDocument();
  const fileInput = useRef(null);
  const [v, setV] = useState(() => ({
    titleEn: doc?.titleEn ?? "",
    titleAr: doc?.titleAr ?? "",
    shortEn: doc?.shortEn ?? "",
    shortAr: doc?.shortAr ?? "",
    descriptionEn: doc?.descriptionEn ?? "",
    descriptionAr: doc?.descriptionAr ?? "",
    isActive: doc?.isActive ?? true,
  }));
  const [file, setFile] = useState(null);
  const [cover, setCover] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (["titleEn", "titleAr", "descriptionEn", "descriptionAr"].some((k) => !v[k].trim())) return setError(t("required"));
    if (!doc && !file) return setError(t("fields.noFile"));
    setSaving(true);
    try {
      const saved = doc ? await update.mutateAsync({ id: doc.id, ...v }) : await create.mutateAsync({ ...v, file });
      // The cover: uploaded once the document exists, its address kept on the document
      if (cover.file) {
        const pic = await attachmentsService.upload({ ownerType: "document", ownerId: saved.id, purpose: "cover", file: cover.file });
        await update.mutateAsync({ id: saved.id, cover: pic.urls.medium ?? pic.urls.large ?? pic.urls.small });
      } else if (cover.pick) {
        await update.mutateAsync({ id: saved.id, cover: cover.pick.src });
      } else if (cover.remove) await update.mutateAsync({ id: saved.id, cover: "" });
      toast.success(t(doc ? "saved" : "added"));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} title={t(doc ? "edit" : "add")} closeLabel={tc("close")} wide>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {PAIRS.map(([key, max, multi]) => (
          <div key={key} className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {["En", "Ar"].map((lang) => {
              const id = `doc-${key}-${lang}`;
              const props = { id, dir: lang === "Ar" ? "rtl" : "ltr", lang: lang === "Ar" ? "ar" : "en", maxLength: max, value: v[`${key}${lang}`], onChange: set(`${key}${lang}`) };
              return (
                <Field key={lang} label={`${t(`fields.${key}`)} · ${t(`fields.${lang.toLowerCase()}`)}`} htmlFor={id} hint={key === "short" && lang === "En" ? t("fields.shortHint") : undefined}>
                  {multi ? <textarea rows={3} className={textarea} {...props} /> : <Input {...props} />}
                </Field>
              );
            })}
          </div>
        ))}

        {!doc && (
          <Field label={t("fields.file")} hint={t("fields.fileHint")}>
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
              <FileText className="size-6 shrink-0 text-muted" aria-hidden />
              <span className={cn("min-w-0 flex-1 truncate text-[0.9rem]", !file && "text-muted")} dir={file ? "ltr" : undefined}>
                {file ? `${file.name} · ${size(file.size)}` : t("fields.noFile")}
              </span>
              <Button size="sm" variant="secondary" onClick={() => fileInput.current?.click()}>
                <Upload aria-hidden />
                {t(file ? "replace" : "fields.file")}
              </Button>
              <input ref={fileInput} type="file" accept={FILE_ACCEPT} hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
          </Field>
        )}

        <ImagePicker
          label={t("fields.cover")}
          hint={t("fields.coverHint")}
          current={doc?.coverPreview ? { urls: { medium: doc.coverPreview } } : null}
          value={cover}
          onChange={setCover}
          actions={<LibraryButton onPick={([m]) => m && setCover({ pick: { src: m.src, preview: m.previewThumb } })} />}
          aspect="aspect-[3/4]"
          width="w-32"
        />

        <div className="flex items-center gap-3">
          <Switch checked={v.isActive} onChange={(isActive) => setV((s) => ({ ...s, isActive }))} label={t("fields.shown")} />
          <span className="text-sm text-ink">{t("fields.shown")}</span>
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {doc?.stamp && <RecordStamp stamp={doc.stamp} />}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {tc("cancel")}
          </Button>
          <Button type="submit" loading={saving}>
            {doc ? tc("saveChanges") : t("add")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
