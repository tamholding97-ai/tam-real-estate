"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ImageOff, Play, Search, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { StatusTabs } from "@/components/ui/status-tabs";
import { useFileSize } from "@/features/company-profiles/components/document-parts";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUrlParams } from "@/hooks/use-url-params";
import { mediaService } from "@/services/media.service";
import { useMedia, useMediaChange } from "../hooks/use-media";
import { MediaDrawer } from "./media-drawer";
import { MediaVisual, PHOTO_ACCEPT, useMediaName, videoHost } from "./media-parts";
import { VideoDialog } from "./video-dialog";

const TYPES = ["all", "photo", "video", "file", "unused"];
const isUsed = (m) => m.type === "file" || m.used > 0;

/**
 * The Saved Gallery, as in the prototype: every photo, video link and document the website uses, with
 * where each is used. Upload a photo or add a video link; one opens in the drawer (?open=).
 */
export function SavedGalleryView() {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const name = useMediaName();
  const size = useFileSize();
  const { get, set } = useUrlParams();
  const media = useMedia();
  const upload = useMediaChange(mediaService.upload);
  const fileRef = useRef(null);
  const [type, setType] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("new");
  const [addingVideo, setAddingVideo] = useState(false);

  const all = media.data ?? [];
  const counts = Object.fromEntries(
    TYPES.map((k) => [
      k,
      all.filter((m) => (k === "all" ? true : k === "unused" ? !isUsed(m) : m.type === k)).length,
    ]),
  );
  const q = search.trim().toLocaleLowerCase(locale);
  const list = all
    .filter((m) => (type === "all" ? true : type === "unused" ? !isUsed(m) : m.type === type))
    .filter(
      (m) =>
        !q || [m.altEn, m.altAr, m.fileName, m.url].join(" ").toLocaleLowerCase(locale).includes(q),
    )
    .sort((a, b) =>
      sort === "name" ? name(a).localeCompare(name(b), locale) : b.addedAt.localeCompare(a.addedAt),
    );

  const onUpload = (file) => {
    if (!file) return;
    upload.mutate(file, {
      onSuccess: (m) => {
        toast.success(t("mg.uploaded"));
        setType("all");
        setSort("new");
        set({ open: m.id });
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  };

  // "Website photo · 64.1 KB": the size reads left to right in Arabic too
  const meta = (m) => {
    const first =
      m.type === "photo"
        ? t(m.origin === "site" ? "mg.src.site" : "mg.src.upload")
        : m.type === "video"
          ? videoHost(m.url, t)
          : m.fileType;
    return (
      <>
        {first}
        {m.type !== "video" && m.sizeBytes ? (
          <>
            {" · "}
            <span dir="ltr">{size(m.sizeBytes)}</span>
          </>
        ) : null}
      </>
    );
  };

  return (
    <>
      <PageHeader
        title={t("mg.title")}
        description={t("mg.sub")}
        actions={
          <>
            <Button variant="secondary" onClick={() => setAddingVideo(true)}>
              <Play aria-hidden />
              {t("mg.addVideo")}
            </Button>
            <Button onClick={() => fileRef.current?.click()} loading={upload.isPending}>
              <Upload aria-hidden />
              {t("mg.upload")}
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
        }
      />

      <Panel>
        <div className="border-line flex flex-wrap items-center gap-2.5 border-b px-5 py-3 max-sm:px-4">
          <StatusTabs
            label={t("mg.title")}
            value={type}
            onChange={setType}
            options={TYPES.map((k) => ({ value: k, label: `${t(`mg.f.${k}`)} · ${counts[k]}` }))}
          />
          <div className="relative ms-auto min-w-[220px] flex-1 sm:max-w-[320px]">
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
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label={t("mg.sort")}
            className="h-10 w-auto"
          >
            <option value="new">{t("mg.sortNew")}</option>
            <option value="name">{t("mg.sortName")}</option>
          </Select>
        </div>

        <div className="p-5 max-sm:p-4">
          {media.isPending ? (
            <div className="grid h-64 place-items-center">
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
          ) : list.length === 0 ? (
            <StateMessage icon={ImageOff} title={t("mg.emptyT")} description={t("mg.emptyP")} />
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-4 max-sm:grid-cols-2 max-sm:gap-3">
              {list.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => set({ open: m.id })}
                    className="group border-line bg-surface hover:border-line-2 focus-visible:outline-accent flex size-full flex-col overflow-hidden rounded-[18px] border text-start shadow-[var(--shadow-panel)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span className="border-line block aspect-[4/3] border-b">
                      <MediaVisual m={m} />
                    </span>
                    <span className="grid min-w-0 flex-1 content-start gap-0.5 px-3.5 pt-3 pb-2">
                      <b className="text-ink truncate text-[0.92rem] font-semibold">{name(m)}</b>
                      <small className="text-muted truncate text-[0.8rem]">{meta(m)}</small>
                    </span>
                    <span className="px-3.5 pb-3">
                      {m.type === "file" ? (
                        <Badge tone="brand">{t("mg.inProfiles")}</Badge>
                      ) : m.used ? (
                        <Badge tone="success">{t("mg.usedN", { n: m.used })}</Badge>
                      ) : (
                        <Badge>{t("mg.unused")}</Badge>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-line text-muted flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-[0.84rem] max-sm:px-4">
          <span>{t("mg.count", { n: list.length })}</span>
          <span>{t("mg.storeNote")}</span>
        </div>
      </Panel>

      <MediaDrawer id={get("open")} all={all} onClose={() => set({ open: null })} />
      {addingVideo && (
        <VideoDialog onClose={() => setAddingVideo(false)} onAdded={(m) => set({ open: m.id })} />
      )}
    </>
  );
}
