"use client";

import { useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ExternalLink,
  FileText,
  Info,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Drawer, DrawerSection } from "@/components/ui/drawer";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useFileSize } from "@/features/company-profiles/components/document-parts";
import { FieldList, setAt, validate } from "@/features/site-content/components/fields";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { mediaService } from "@/services/media.service";
import { useMediaChange, useMediaItem } from "../hooks/use-media";
import { MediaVisual, PHOTO_ACCEPT, useMediaName, useUseLink, videoHost } from "./media-parts";
import { RecordStamp } from "@/components/ui/record-stamp";
import { VIDEO_FIELDS, posterUpload } from "./video-dialog";

const PHOTO_FIELDS = [{ k: "alt", type: "bi", label: "mg.alt", hint: "mg.altHint", max: 140 }];

/** One photo, video or document: preview, its description or title (and a video's link and cover), details and where it's used. */
export function MediaDrawer({ id, all, onClose }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const name = useMediaName();
  const isFile = Boolean(id?.startsWith("doc:"));
  const one = useMediaItem(isFile ? null : id);
  const m = isFile ? all.find((x) => x.id === id) : one.data;
  if (!id) return null;

  // The drawer around a body; the editing body adds its footer
  const shell = (children, footer) => (
    <Drawer
      open
      onClose={onClose}
      title={m ? <bdi>{name(m)}</bdi> : t("mg.title")}
      meta={
        m && (
          <>
            <Badge>{t(`mg.type.${m.type}`)}</Badge>
            {m.type === "photo" && (
              <span className="text-muted text-[0.84rem]">
                {t(m.origin === "site" ? "mg.src.site" : "mg.src.upload")}
              </span>
            )}
            {m.type === "video" && (
              <span className="text-muted text-[0.84rem]">{videoHost(m.url, t)}</span>
            )}
          </>
        )
      }
      footer={footer}
      closeLabel={tc("close")}
    >
      {children}
    </Drawer>
  );
  if (isFile)
    return shell(
      m ? <FileBody m={m} /> : <StateMessage icon={AlertCircle} title={t("mg.emptyT")} />,
    );
  if (one.isPending)
    return shell(
      <div className="grid h-64 place-items-center">
        <Spinner label={tc("loading")} />
      </div>,
    );
  if (one.isError)
    return shell(
      <StateMessage
        icon={AlertCircle}
        title={errorMessage(one.error)}
        action={
          <Button variant="secondary" onClick={() => one.refetch()}>
            {tc("retry")}
          </Button>
        }
      />,
    );
  return <MediaBody key={`${m.id}:${m.updatedAt}`} m={m} onClose={onClose} shell={shell} />;
}

function Preview({ m }) {
  // The shape is kept on a box without overflow, so the drawer's rows don't squeeze it to nothing
  return (
    <div className={cn("relative", m.type === "file" ? "aspect-[16/7]" : "aspect-[16/10]")}>
      <div className="border-line absolute inset-0 overflow-hidden rounded-2xl border">
        <MediaVisual m={m} large />
      </div>
    </div>
  );
}

function Details({ rows }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-[0.92rem]">
      {rows.filter(Boolean).map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="text-ink min-w-0 [overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Note({ children }) {
  return (
    <p className="border-line bg-surface-2 text-ink-2 flex items-start gap-2.5 rounded-[14px] border px-3.5 py-3 text-[0.9rem]">
      <Info className="text-brand mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function FileBody({ m }) {
  const t = useTranslations("siteContent");
  const format = useFormatter();
  const size = useFileSize();
  return (
    <>
      <Preview m={m} />
      <DrawerSection title={t("mg.details")}>
        <Details
          rows={[
            [
              t("mg.file"),
              <bdi key="f" dir="ltr">
                {m.fileName}
              </bdi>,
            ],
            [
              t("mg.size"),
              <span key="s" dir="ltr">
                {[m.fileType, m.sizeBytes && size(m.sizeBytes)].filter(Boolean).join(" · ")}
              </span>,
            ],
            [t("mg.updated"), format.dateTime(new Date(m.addedAt), { dateStyle: "medium" })],
          ]}
        />
        <Note>{t("mg.fileNote")}</Note>
        <div>
          <Link
            href="/company-profiles"
            className={buttonVariants({ size: "sm", variant: "secondary" })}
          >
            <FileText aria-hidden />
            {t("mg.openProfiles")}
          </Link>
        </div>
      </DrawerSection>
    </>
  );
}

function MediaBody({ m, onClose, shell }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const format = useFormatter();
  const size = useFileSize();
  const errorMessage = useErrorMessage();
  const name = useMediaName();
  const linkFor = useUseLink();
  const [confirm, confirmDialog] = useConfirm();
  const fileRef = useRef(null);
  const start = { alt: { en: m.altEn, ar: m.altAr }, url: m.url, poster: m.src };
  const [draft, setDraft] = useState(start);
  const [errs, setErrs] = useState({});
  const isVideo = m.type === "video";
  const fields = isVideo ? VIDEO_FIELDS : PHOTO_FIELDS;
  const dirty = JSON.stringify(draft) !== JSON.stringify(start);
  const onError = (e) => toast.error(errorMessage(e));

  // A video's new link or cover reaches the gallery items showing it; a replaced photo, every place
  const save = useMediaChange(mediaService.update, { everywhere: isVideo });
  const replace = useMediaChange(mediaService.replace, { everywhere: true });
  const remove = useMediaChange(mediaService.remove);

  const submit = () => {
    const found = validate(fields, draft, t);
    setErrs(found);
    if (Object.keys(found).length) return;
    const payload = {
      id: m.id,
      altEn: draft.alt.en.trim(),
      altAr: draft.alt.ar.trim(),
      ...(isVideo ? { url: draft.url.trim(), poster: draft.poster } : {}),
    };
    save.mutate(payload, { onSuccess: () => toast.success(t("mg.saved")), onError });
  };
  const onReplace = async (file) => {
    if (
      !file ||
      !(await confirm({
        title: t("mg.replaceQ"),
        description: t("mg.replaceP", { n: m.used }),
        confirmLabel: t("mg.replace"),
      }))
    )
      return;
    replace.mutate(
      { id: m.id, file },
      { onSuccess: () => toast.success(t("mg.replaced")), onError },
    );
  };
  const del = async () => {
    if (!(await confirm({ title: t("mg.delQ", { name: name(m) }), confirmLabel: tc("delete") })))
      return;
    remove.mutate(m.id, {
      onSuccess: () => {
        toast.success(t("mg.deleted"));
        onClose();
      },
      onError,
    });
  };
  const canDelete = m.origin !== "site" && m.used === 0;

  return shell(
    <>
      <Preview m={{ ...m, ...(isVideo && { preview: draft.poster ? m.preview : null }) }} />

      <DrawerSection title={t(isVideo ? "mg.vTitle" : "mg.alt")}>
        <FieldList
          fields={fields}
          data={draft}
          onChange={(path, v) => setDraft((d) => setAt(d, path, v))}
          errs={errs}
          ctx={{ upload: posterUpload }}
          idPrefix="mdr"
        />
        {isVideo && m.url && (
          <div>
            <a
              href={m.url}
              target="_blank"
              rel="noopener"
              className={buttonVariants({ size: "sm", variant: "ghost" })}
            >
              <ExternalLink aria-hidden />
              {t("mg.openVideo")}
            </a>
          </div>
        )}
      </DrawerSection>

      <DrawerSection title={t("mg.details")}>
        <Details
          rows={[
            !isVideo && [
              t("mg.file"),
              <bdi key="f" dir="ltr">
                {m.fileName}
              </bdi>,
            ],
            !isVideo && [
              t("mg.size"),
              // The numbers read left to right; the unit follows the page
              <span key="s">
                {m.sizeBytes ? <span dir="ltr">{size(m.sizeBytes)}</span> : "—"}
                {m.width ? (
                  <>
                    {" · "}
                    {t.rich("mg.dims", {
                      n: () => <span dir="ltr">{`${m.width} × ${m.height}`}</span>,
                    })}
                  </>
                ) : null}
              </span>,
            ],
            [
              t("mg.added"),
              m.addedBy
                ? t("mg.addedBy", {
                    when: format.dateTime(new Date(m.addedAt), { dateStyle: "medium" }),
                    who: m.addedBy,
                  })
                : format.dateTime(new Date(m.addedAt), { dateStyle: "medium" }),
            ],
          ]}
        />
        <RecordStamp stamp={m.stamp} created={false} className="mt-3" />
      </DrawerSection>

      <DrawerSection title={t("mg.usedIn")}>
        {m.uses.length ? (
          <ul className="grid gap-2">
            {m.uses.map((u, i) => {
              const l = linkFor(u);
              return (
                <li key={i}>
                  <Link
                    href={l.href}
                    className="border-line bg-surface hover:border-line-2 hover:bg-surface-2 flex items-center gap-3 rounded-[14px] border px-3.5 py-2.5 transition-colors"
                  >
                    <span className="grid min-w-0 flex-1">
                      <b className="text-ink truncate font-semibold">{l.name}</b>
                      <small className="text-muted text-[0.8rem]">{l.page}</small>
                    </span>
                    <ArrowUpRight
                      className="text-muted size-4 shrink-0 rtl:-scale-x-100"
                      aria-hidden
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted text-[0.9rem]">{t("mg.notUsed")}</p>
        )}
        {m.origin === "site" ? (
          <Note>{t("mg.siteNote")}</Note>
        ) : (
          m.used > 0 && <Note>{t("mg.inUseNote")}</Note>
        )}
      </DrawerSection>

      <input
        ref={fileRef}
        type="file"
        accept={PHOTO_ACCEPT}
        hidden
        onChange={(e) => {
          onReplace(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {confirmDialog}
    </>,
    <>
      {canDelete && (
        <Button
          variant="ghost"
          size="sm"
          className="text-danger hover:bg-danger-soft me-auto"
          onClick={del}
          loading={remove.isPending}
        >
          <Trash2 aria-hidden />
          {tc("delete")}
        </Button>
      )}
      {!canDelete && <span className="me-auto" />}
      {!isVideo && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fileRef.current?.click()}
          loading={replace.isPending}
        >
          <RefreshCw aria-hidden />
          {t("mg.replace")}
        </Button>
      )}
      <span className={cn("text-[0.84rem]", dirty ? "text-warning font-semibold" : "text-muted")}>
        {t(dirty ? "unsaved" : "clean")}
      </span>
      <Button size="sm" onClick={submit} loading={save.isPending} disabled={!dirty}>
        <Check aria-hidden />
        {tc("saveChanges")}
      </Button>
    </>,
  );
}
