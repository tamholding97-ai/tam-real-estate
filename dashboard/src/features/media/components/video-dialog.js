"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldList, setAt, validate } from "@/features/site-content/components/fields";
import { useErrorMessage } from "@/hooks/use-error-message";
import { mediaService } from "@/services/media.service";
import { useMediaChange } from "../hooks/use-media";

// A video link's fields (the API checks the same: a YouTube or Vimeo link, a title in both languages)
export const VIDEO_FIELDS = [
  {
    k: "url",
    type: "url",
    label: "mg.vUrl",
    hint: "mg.vUrlHint",
    req: true,
    max: 300,
    full: true,
    check: (v) =>
      /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(String(v).trim())
        ? ""
        : "mg.vUrlBad",
  },
  { k: "alt", type: "bi", label: "mg.vTitle", req: true, max: 140 },
  { k: "poster", type: "picture", label: "mg.poster", hint: "mg.posterHint" },
];

/** A cover uploaded from a video's form goes into the Saved Gallery like any photo */
export const posterUpload = async (file) => (await mediaService.upload(file)).src;

/** Add a video link: its link, title and an optional cover photo */
export function VideoDialog({ onClose, onAdded }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const [draft, setDraft] = useState({ url: "", alt: { en: "", ar: "" }, poster: "" });
  const [errs, setErrs] = useState({});
  const add = useMediaChange(mediaService.addVideo);
  const submit = (e) => {
    e.preventDefault();
    const found = validate(VIDEO_FIELDS, draft, t);
    setErrs(found);
    if (Object.keys(found).length) return;
    add.mutate(
      {
        url: draft.url.trim(),
        altEn: draft.alt.en.trim(),
        altAr: draft.alt.ar.trim(),
        poster: draft.poster,
      },
      {
        onSuccess: (m) => {
          toast.success(t("mg.videoAdded"));
          onClose();
          onAdded?.(m);
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };
  return (
    <Dialog open onClose={onClose} title={t("mg.addVideo")} closeLabel={tc("close")} wide>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FieldList
          fields={VIDEO_FIELDS}
          data={draft}
          onChange={(path, v) => setDraft((d) => setAt(d, path, v))}
          errs={errs}
          ctx={{ upload: posterUpload }}
          idPrefix="video"
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {tc("cancel")}
          </Button>
          <Button type="submit" loading={add.isPending}>
            <Plus aria-hidden />
            {t("mg.addVideo")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
