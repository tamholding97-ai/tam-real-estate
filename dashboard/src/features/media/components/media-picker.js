"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, Check, Images, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useErrorMessage } from "@/hooks/use-error-message";
import { cn } from "@/lib/cn";
import { mediaService } from "@/services/media.service";
import { useMedia, useMediaChange } from "../hooks/use-media";
import { MediaVisual, PHOTO_ACCEPT, useMediaName } from "./media-parts";

/**
 * Choose from the Saved Gallery (the prototype's photo library): the website's photos, the uploaded ones
 * and, for `kind` "video", the video links. A photo uploaded here is added to the gallery and chosen.
 * `multiple`: several photos at once; `taken`: addresses already used (shown, not choosable).
 * `onPick(items)` gets the chosen gallery items ({ id, src, thumb, previewThumb, url, altEn, altAr, … }).
 */
export function MediaPicker({ kind = "photo", multiple = false, taken = [], onPick, onClose }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const name = useMediaName();
  const media = useMedia();
  const upload = useMediaChange(mediaService.upload);
  const fileRef = useRef(null);
  const [chosen, setChosen] = useState([]);
  const [search, setSearch] = useState("");

  const q = search.trim().toLocaleLowerCase(locale);
  const items = (media.data ?? []).filter(
    (m) =>
      m.type === kind &&
      (!q || [m.altEn, m.altAr, m.fileName, m.url].join(" ").toLocaleLowerCase(locale).includes(q)),
  );
  const groups =
    kind === "video"
      ? [["pick.videos", items]]
      : [
          ["pick.upload", items.filter((m) => m.origin !== "site")],
          ["pick.site", items.filter((m) => m.origin === "site")],
        ];
  const isTaken = (m) => taken.includes(m.src) || taken.includes(m.thumb);
  const toggle = (id) =>
    setChosen((c) => (multiple ? (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]) : [id]));

  const onUpload = (file) => {
    if (!file) return;
    upload.mutate(file, {
      onSuccess: (m) => {
        toast.success(t("mg.uploaded"));
        setSearch("");
        setChosen((c) => (multiple ? [...c, m.id] : [m.id]));
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  };
  const done = () => {
    const all = media.data ?? [];
    onPick(chosen.map((id) => all.find((m) => m.id === id)).filter(Boolean));
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(kind === "video" ? "pick.titleVideo" : multiple ? "pick.title" : "pick.titleOne")}
      description={kind === "video" ? undefined : t("pick.hint")}
      closeLabel={tc("close")}
      wide
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="text-muted pointer-events-none absolute start-3.5 top-1/2 size-[17px] -translate-y-1/2"
              aria-hidden
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("mg.search")}
              aria-label={t("mg.search")}
              className="h-10 ps-10"
            />
          </div>
          {kind !== "video" && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileRef.current?.click()}
                loading={upload.isPending}
              >
                <Upload aria-hidden />
                {t("pick.uploadNew")}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept={PHOTO_ACCEPT}
                hidden
                onChange={(e) => {
                  onUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </>
          )}
        </div>

        <div className="-mx-1 max-h-[min(56vh,520px)] overflow-y-auto px-1 pb-1">
          {media.isPending ? (
            <div className="grid h-48 place-items-center">
              <Spinner label={tc("loading")} />
            </div>
          ) : media.isError ? (
            <StateMessage
              icon={AlertCircle}
              title={t("mg.loadFailed")}
              description={errorMessage(media.error)}
              action={
                <Button variant="secondary" onClick={() => media.refetch()}>
                  {tc("retry")}
                </Button>
              }
            />
          ) : items.length === 0 ? (
            <StateMessage
              icon={Images}
              title={q ? t("pick.none") : kind === "video" ? t("pick.noVideos") : t("mg.emptyT")}
            />
          ) : (
            <div
              className="flex flex-col gap-4"
              role={multiple ? "group" : "radiogroup"}
              aria-label={t("mg.title")}
            >
              {groups
                .filter(([, list]) => list.length)
                .map(([label, list]) => (
                  <section key={label} className="grid gap-2.5">
                    <h3 className="caps text-muted !text-[0.72rem] font-bold [html[lang=ar]_&]:!text-[0.84rem]">
                      {t(label)}
                    </h3>
                    <ul className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2.5">
                      {list.map((m) => {
                        const used = isTaken(m);
                        const on = chosen.includes(m.id);
                        return (
                          <li key={m.id}>
                            <button
                              type="button"
                              role={multiple ? "checkbox" : "radio"}
                              aria-checked={on}
                              disabled={used}
                              onClick={() => toggle(m.id)}
                              onDoubleClick={() =>
                                !multiple && !used && (setChosen([m.id]), onPick([m]), onClose())
                              }
                              className={cn(
                                "group bg-surface relative flex w-full flex-col overflow-hidden rounded-[14px] border text-start transition-[border-color,box-shadow] duration-150",
                                on
                                  ? "border-brand ring-brand ring-2"
                                  : "border-line hover:border-line-2",
                                used && "cursor-not-allowed opacity-50",
                              )}
                            >
                              <span className="block aspect-[4/3]">
                                <MediaVisual m={m} />
                              </span>
                              <span className="text-ink truncate px-2.5 py-2 text-[0.82rem] font-semibold">
                                {used ? t("pick.already") : name(m)}
                              </span>
                              <span
                                className={cn(
                                  "absolute end-2 top-2 grid size-6 place-items-center rounded-full border-2 border-white shadow transition-colors",
                                  on ? "bg-brand text-white" : "bg-black/25 text-transparent",
                                )}
                                aria-hidden
                              >
                                <Check className="size-3.5" />
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {tc("cancel")}
          </Button>
          <Button onClick={done} disabled={!chosen.length}>
            <Check aria-hidden />
            {kind === "video"
              ? t("pick.useVideo")
              : multiple
                ? t("pick.addN", { n: chosen.length })
                : t("pick.use")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** A "Choose from Saved Gallery" button with its picker */
export function LibraryButton({
  kind = "photo",
  multiple = false,
  taken,
  onPick,
  label,
  size = "sm",
  variant = "secondary",
  disabled,
  className,
}) {
  const t = useTranslations("siteContent");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size={size}
        variant={variant}
        onClick={() => setOpen(true)}
        disabled={disabled}
        className={className}
      >
        <Images aria-hidden />
        {label ?? t("pick.choose")}
      </Button>
      {open && (
        <MediaPicker
          kind={kind}
          multiple={multiple}
          taken={taken}
          onPick={onPick}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
