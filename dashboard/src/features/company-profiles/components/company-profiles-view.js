"use client";

import { useRef, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ArrowDown, ArrowUp, Download, FileText, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Input, Select } from "@/components/ui/input";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { Switch } from "@/components/ui/switch";
import { Table, Td, Th } from "@/components/ui/table";
import { useAuth } from "@/features/auth/auth-provider";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUrlParams } from "@/hooks/use-url-params";
import { cn } from "@/lib/cn";
import { documentsService } from "@/services/documents.service";
import { useDeleteDocument, useDocuments, useDownloads, useOrderDocuments, useReplaceDocumentFile, useUpdateDocument } from "../hooks/use-documents";
import { DocumentDialog } from "./document-dialog";
import { FILE_ACCEPT, useFileSize } from "./document-parts";
import { DownloadDrawer } from "./download-drawer";
import { SectionTextCard } from "@/features/site-content/components/list-section";

// The heading above the documents on the website's Company Profile page
const HEAD_FIELDS = [
  { k: "eyebrow", type: "bi", label: "ld.f.eyebrow", req: true, max: 40 },
  { k: "title", type: "bi", label: "ld.f.title", req: true, max: 80 },
  { k: "lead", type: "bi", label: "ld.f.lead", area: true, rows: 2, max: 240 },
];

/**
 * Company Profiles, as in the prototype: the documents on the website (cover, title, description, file,
 * shown or hidden, order, replace, edit, delete) and everyone who downloaded one, with CSV.
 */
export function CompanyProfilesView() {
  const t = useTranslations("companyProfiles");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const { can } = useAuth();
  const [dialog, setDialog] = useState(null);
  const [exporting, setExporting] = useState(false);
  const { get, set } = useUrlParams();
  const docs = useDocuments();
  const seeDownloads = can("members.view");
  // The downloads' filters (the CSV exports what the list shows)
  const [search, setSearch] = useState("");
  const [document, setDocument] = useState("");
  const term = useDebouncedValue(search.trim(), 250);
  const filters = { search: term || undefined, document: document || undefined };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await documentsService.exportDownloads(filters);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            {seeDownloads && can("data.export") && (
              <Button variant="secondary" onClick={exportCsv} loading={exporting}>
                <Download aria-hidden />
                {tc("exportCsv")}
              </Button>
            )}
            <Button onClick={() => setDialog({})}>
              <Plus aria-hidden />
              {t("add")}
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-5">
        <SectionTextCard head="documents-head" fields={HEAD_FIELDS} />
        <Panel>
          <h2 className="font-display px-[22px] pt-5 text-[1.28rem] text-ink [html[lang=ar]_&]:font-semibold max-sm:px-4">{t("docs")}</h2>
          <div className="px-[22px] pb-[22px] pt-3 max-sm:px-4">
            {docs.isPending ? (
              <div className="grid h-40 place-items-center">
                <Spinner label={tc("loading")} />
              </div>
            ) : docs.isError ? (
              <StateMessage icon={AlertCircle} title={t("loadFailed")} description={errorMessage(docs.error)} action={<Button variant="secondary" onClick={() => docs.refetch()}>{tc("retry")}</Button>} />
            ) : docs.data.length === 0 ? (
              <p className="py-6 text-muted">{t("noDocs")}</p>
            ) : (
              <div className="divide-y divide-line">
                {docs.data.map((doc, i) => (
                  <DocumentRow key={doc.id} doc={doc} all={docs.data} index={i} onEdit={() => setDialog(doc)} />
                ))}
              </div>
            )}
          </div>
        </Panel>

        {seeDownloads && (
          <Downloads docs={docs.data ?? []} filters={filters} search={search} setSearch={setSearch} document={document} setDocument={setDocument} onOpen={(id) => set({ open: id })} />
        )}
      </div>

      {dialog && <DocumentDialog doc={dialog.id ? dialog : null} onClose={() => setDialog(null)} />}
      {seeDownloads && <DownloadDrawer id={get("open")} onClose={() => set({ open: null })} />}
    </>
  );
}

// ---------------------------------------------------------------- one document

function DocumentRow({ doc, all, index, onEdit }) {
  const t = useTranslations("companyProfiles");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const size = useFileSize();
  const errorMessage = useErrorMessage();
  const [confirm, confirmDialog] = useConfirm();
  const fileInput = useRef(null);
  const update = useUpdateDocument();
  const replace = useReplaceDocumentFile();
  const order = useOrderDocuments();
  const remove = useDeleteDocument();
  const onError = (e) => toast.error(errorMessage(e));

  const move = (step) => {
    const ids = all.map((d) => d.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    order.mutate(ids, { onError });
  };
  const del = async () => {
    if (!(await confirm({ title: t("deleteTitle", { name: doc.title }), description: t("deleteText"), confirmLabel: t("deleteLabel", { name: doc.short }) }))) return;
    remove.mutate(doc.id, { onSuccess: () => toast.success(t("deleted")), onError });
  };

  return (
    <div className={cn("grid grid-cols-[88px_minmax(0,1fr)] gap-4 py-5 first:pt-2 last:pb-0 max-sm:grid-cols-[64px_minmax(0,1fr)] max-sm:gap-3", !doc.isActive && "[&>span]:opacity-60")}>
      <span className="grid aspect-[3/4] place-items-center overflow-hidden rounded-xl border border-line bg-surface-2 text-muted">
        {doc.coverPreview ? (
          // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded picture
          <img src={doc.coverPreview} alt="" className="size-full object-cover" />
        ) : (
          <FileText className="size-7" strokeWidth={1.4} aria-hidden />
        )}
      </span>
      <div className="grid min-w-0 gap-1.5">
        <p className="font-semibold text-ink">{doc.title}</p>
        <p className="text-[0.92rem] text-ink-2">{doc.description}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.85rem] text-muted">
          <Badge>{doc.file.type}</Badge>
          {doc.file.size > 0 && <span dir="ltr">{size(doc.file.size)}</span>}
          {doc.file.pages > 0 && <span>{t("pages", { n: doc.file.pages })}</span>}
          <span dir="ltr" className="[overflow-wrap:anywhere]">
            {doc.file.name}
          </span>
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.85rem] text-muted">
          <span>
            <b className="font-semibold text-ink">{t("downloadsCount", { count: doc.downloads.total })}</b> · {t("last30", { n: format.number(doc.downloads.last30Days) })}
          </span>
          <span>{t("updated", { when: format.relativeTime(new Date(doc.file.updatedAt), now) })}</span>
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2.5 text-[0.88rem] text-ink-2">
            <Switch
              checked={doc.isActive}
              disabled={update.isPending}
              label={t("fields.shown")}
              onChange={(isActive) => update.mutate({ id: doc.id, isActive }, { onSuccess: () => toast.success(t(isActive ? "shown" : "hidden")), onError })}
            />
            {t(doc.isActive ? "shown" : "hidden")}
          </span>
          <Button size="sm" variant="secondary" loading={replace.isPending} onClick={() => fileInput.current?.click()}>
            <Upload aria-hidden />
            {t("replace")}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept={FILE_ACCEPT}
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) replace.mutate({ id: doc.id, file }, { onSuccess: (d) => toast.success(t("replaced", { name: d.short, file: d.file.name })), onError });
            }}
          />
          <Button size="sm" variant="secondary" onClick={onEdit} aria-label={t("editLabel", { name: doc.short })}>
            <Pencil aria-hidden />
            {t("edit")}
          </Button>
          <span className="ms-auto flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => move(-1)} disabled={index === 0 || order.isPending} aria-label={t("moveUp", { name: doc.short })}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => move(1)} disabled={index === all.length - 1 || order.isPending} aria-label={t("moveDown", { name: doc.short })}>
              <ArrowDown />
            </Button>
            <Button variant="ghost" size="icon" className="text-danger hover:bg-danger-soft" onClick={del} disabled={remove.isPending} aria-label={t("deleteLabel", { name: doc.short })}>
              <Trash2 />
            </Button>
          </span>
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}

// ---------------------------------------------------------------- who downloaded

function Downloads({ docs, filters, search, setSearch, document, setDocument, onOpen }) {
  const t = useTranslations("companyProfiles");
  const tc = useTranslations("common");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const errorMessage = useErrorMessage();
  const { page, setPage, pageSize, setPageSize, resetPage } = usePagination("downloads", 20);
  const { data, isPending, isError, error, refetch } = useDownloads({ ...filters, page, pageSize });
  const date = (iso) => format.dateTime(new Date(iso), { day: "numeric", month: "short", year: "numeric" });

  return (
    <Panel>
      <div className="px-[22px] pt-5 max-sm:px-4">
        <h2 className="font-display text-[1.28rem] text-ink [html[lang=ar]_&]:font-semibold">{t("reqs")}</h2>
        <p className="mt-1 text-[0.88rem] text-muted">{t("reqsHint")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-5 py-3 max-sm:px-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-[17px] -translate-y-1/2 text-muted" aria-hidden />
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
            placeholder={t("search")}
            aria-label={t("search")}
            className="h-10 ps-10"
          />
        </div>
        <Select
          value={document}
          onChange={(e) => {
            setDocument(e.target.value);
            resetPage();
          }}
          aria-label={t("columns.document")}
          className="h-10 w-auto max-sm:w-full"
        >
          <option value="">{t("docAll")}</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.short}
            </option>
          ))}
        </Select>
      </div>

      {isPending ? (
        <div className="grid h-48 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      ) : isError ? (
        <StateMessage icon={AlertCircle} title={t("downloadsFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
      ) : data.items.length === 0 ? (
        <StateMessage icon={Download} title={t("empty")} description={t("emptyHint")} />
      ) : (
        <>
          <div className="max-[760px]:hidden">
            <Table dense>
              <thead>
                <tr>
                  <Th>{t("columns.person")}</Th>
                  <Th>{t("columns.phone")}</Th>
                  <Th>{t("columns.document")}</Th>
                  <Th>{t("columns.website")}</Th>
                  <Th>{t("columns.date")}</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((d) => (
                  <tr
                    key={d.id}
                    tabIndex={0}
                    onClick={() => onOpen(d.id)}
                    onKeyDown={(e) => e.key === "Enter" && onOpen(d.id)}
                    className="cursor-pointer transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
                  >
                    <Td>
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar name={d.name} className="size-7 text-[11px]" />
                        <span className="grid min-w-0 leading-tight">
                          <b className="truncate font-semibold">
                            <bdi>{d.name}</bdi>
                          </b>
                          <small className="truncate text-[0.82rem] text-muted" dir="ltr">
                            {d.email}
                          </small>
                        </span>
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <span dir="ltr">{d.phone}</span>
                    </Td>
                    <Td>
                      {d.document.short}
                      {d.accountId && (
                        <Badge tone="success" className="ms-1.5">
                          {t("hasAccount")}
                        </Badge>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap">{t(d.locale === "ar" ? "webAr" : "webEn")}</Td>
                    <Td className="whitespace-nowrap">
                      <span className="grid leading-tight" title={format.dateTime(new Date(d.at), { dateStyle: "medium", timeStyle: "short" })}>
                        <span>{format.relativeTime(new Date(d.at), now)}</span>
                        <small className="text-[0.82rem] text-muted">{date(d.at)}</small>
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <div className="hidden gap-2.5 p-3 max-[760px]:grid">
            {data.items.map((d) => (
              <button key={d.id} type="button" onClick={() => onOpen(d.id)} className="grid gap-2 rounded-2xl border border-line bg-surface p-3.5 text-start hover:bg-surface-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={d.name} className="size-7 text-[11px]" />
                  <span className="grid min-w-0 leading-tight">
                    <b className="truncate font-semibold">
                      <bdi>{d.name}</bdi>
                    </b>
                    <small className="truncate text-[0.84rem] text-muted" dir="ltr">
                      {d.email}
                    </small>
                  </span>
                </span>
                <span className="flex flex-wrap gap-x-3 gap-y-1 text-[0.82rem] text-muted">
                  <span>{d.document.short}</span>
                  <span>{date(d.at)}</span>
                </span>
              </button>
            ))}
          </div>
          <Pagination page={page} pageSize={pageSize} total={data.total} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </Panel>
  );
}
