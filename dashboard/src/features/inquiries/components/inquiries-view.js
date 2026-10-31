"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, Download, Search, UserRound } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { StatusTabs } from "@/components/ui/status-tabs";
import { Table, Td, Th } from "@/components/ui/table";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/cn";
import { inquiriesService } from "@/services/inquiries.service";
import { useInquiries, useInquiryOptions } from "../hooks/use-inquiries";
import { InquiryDrawer } from "./inquiry-drawer";
import { KindPill, STAGES, StagePill, isLate, useDates } from "./inquiry-parts";

const NO_FILTERS = { kind: "", listing: "", assignee: "" };

/** The address bar keeps the open request (?open=) and the tab (?stage=), so both can be linked to */
function useUrlState() {
  const params = useSearchParams();
  const set = useCallback((changes) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
    const query = next.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, []);
  const stage = params.get("stage");
  return { stage: STAGES.includes(stage) ? stage : "", openId: params.get("open"), set };
}

/**
 * Inquiries, as in the prototype: status tabs with counts, search and filters (type, property, who has
 * it), a table that turns into cards on narrow screens, CSV of the filtered list. A row opens the drawer.
 */
export function InquiriesView() {
  const t = useTranslations("inquiries");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const { stage, openId, set } = useUrlState();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [exporting, setExporting] = useState(false);
  const { page, setPage, pageSize, setPageSize, resetPage } = usePagination("inquiries", 20);
  const term = useDebouncedValue(search.trim(), 250);
  const query = { stage: stage || undefined, search: term || undefined, kind: filters.kind || undefined, listing: filters.listing || undefined, assignee: filters.assignee || undefined };
  const { data, isPending, isError, error, isFetching, refetch } = useInquiries({ ...query, page, pageSize });
  const options = useInquiryOptions();

  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    resetPage();
  };
  const filtered = Boolean(term || filters.kind || filters.listing || filters.assignee);
  const exportCsv = async () => {
    setExporting(true);
    try {
      await inquiriesService.exportCsv(query);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };
  const open = (id) => set({ open: id });

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button variant="secondary" onClick={exportCsv} loading={exporting} disabled={!data?.total}>
            <Download aria-hidden />
            {tc("exportCsv")}
          </Button>
        }
      />

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 max-sm:px-4">
          <div className="scrollbar-none -mx-1 max-w-full overflow-x-auto px-1">
            <StatusTabs
              label={t("columns.status")}
              value={stage}
              onChange={(value) => {
                set({ stage: value });
                resetPage();
              }}
              options={["", ...STAGES].map((s) => ({
                value: s,
                label: (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    {s ? t(`stages.${s}`) : t("all")}
                    <span className="min-w-5 rounded-full bg-surface-2 px-1.5 text-[0.74rem] tabular-nums text-muted">{data?.counts?.[s || "all"] ?? "·"}</span>
                  </span>
                ),
              }))}
            />
          </div>
          {isFetching && !isPending && <Spinner />}
        </div>

        <div className="grid grid-cols-[minmax(220px,1fr)_auto_auto_auto] gap-2.5 border-b border-line px-5 py-3 max-lg:grid-cols-3 max-sm:grid-cols-1 max-sm:px-4">
          <div className="relative max-lg:col-span-3 max-sm:col-span-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-[17px] -translate-y-1/2 text-muted" aria-hidden />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder={t("filters.search")}
              aria-label={t("filters.search")}
              className="h-10 ps-10"
            />
          </div>
          <Select value={filters.kind} onChange={setFilter("kind")} aria-label={t("columns.type")} className="h-10">
            <option value="">{t("filters.kindAll")}</option>
            <option value="viewing">{t("kinds.viewing")}</option>
            <option value="enquiry">{t("kinds.enquiry")}</option>
          </Select>
          <Select value={filters.listing} onChange={setFilter("listing")} aria-label={t("columns.property")} className="h-10 max-w-[260px] max-lg:max-w-none">
            <option value="">{t("filters.propAll")}</option>
            {(options.data?.listings ?? []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
          <Select value={filters.assignee} onChange={setFilter("assignee")} aria-label={t("columns.owner")} className="h-10">
            <option value="">{t("filters.asgAll")}</option>
            <option value="me">{t("filters.asgMe")}</option>
            <option value="none">{t("filters.asgNone")}</option>
            {(options.data?.team ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </div>

        {isPending ? (
          <div className="grid h-64 place-items-center">
            <Spinner label={tc("loading")} />
          </div>
        ) : isError ? (
          <StateMessage icon={AlertCircle} title={t("loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
        ) : data.items.length === 0 ? (
          <StateMessage
            icon={Search}
            title={t("empty")}
            description={t("emptyHint")}
            action={
              filtered && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setFilters(NO_FILTERS);
                    resetPage();
                  }}
                >
                  {t("clearFilters")}
                </Button>
              )
            }
          />
        ) : (
          <>
            <InquiryTable items={data.items} onOpen={open} />
            <InquiryCards items={data.items} onOpen={open} />
            <Pagination page={page} pageSize={pageSize} total={data.total} onPageChange={setPage} onPageSizeChange={setPageSize} />
          </>
        )}
      </Panel>

      <InquiryDrawer id={openId} onClose={() => set({ open: null })} />
    </>
  );
}

// ---------------------------------------------------------------- the table (wide screens)

function InquiryTable({ items, onOpen }) {
  const t = useTranslations("inquiries");
  return (
    <div className="max-[880px]:hidden">
      <Table dense>
        <thead>
          <tr>
            <Th>{t("columns.client")}</Th>
            <Th>{t("columns.property")}</Th>
            <Th>{t("columns.type")}</Th>
            <Th className="max-xl:hidden">{t("columns.when")}</Th>
            <Th>{t("columns.received")}</Th>
            <Th>{t("columns.status")}</Th>
            <Th className="w-px" title={t("columns.owner")}>
              <span className="sr-only">{t("columns.owner")}</span>
              <UserRound className="size-4" aria-hidden />
            </Th>
          </tr>
        </thead>
        <tbody>
          {items.map((q) => (
            <tr
              key={q.id}
              tabIndex={0}
              onClick={() => onOpen(q.id)}
              onKeyDown={(e) => e.key === "Enter" && onOpen(q.id)}
              className={cn("cursor-pointer transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none", q.stage === "new" && "[&>td:first-child]:shadow-[inset_3px_0_0_var(--color-gold)] rtl:[&>td:first-child]:shadow-[inset_-3px_0_0_var(--color-gold)]")}
            >
              <Td>
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={q.client.name} className="size-7 text-[11px]" />
                  <span className="grid min-w-0 leading-tight">
                    <b className={cn("truncate", q.stage === "new" ? "font-bold" : "font-semibold")}>
                      <bdi>{q.client.name}</bdi>
                    </b>
                    <small className="truncate text-[0.82rem] text-muted" dir="ltr">
                      {q.client.email}
                    </small>
                  </span>
                </span>
              </Td>
              <Td>
                <span className="flex min-w-0 items-center gap-2.5">
                  {q.thumb && (
                    // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
                    <img src={q.thumb} alt="" className="h-[34px] w-[46px] shrink-0 rounded-[9px] bg-surface-3 object-cover max-[1100px]:hidden" />
                  )}
                  <span className="line-clamp-2 max-w-56 font-medium leading-snug">{q.property}</span>
                </span>
              </Td>
              <Td className="whitespace-nowrap">
                <span className="grid justify-items-start gap-[3px]">
                  <KindPill kind={q.kind} short />
                  <small className="font-mono text-[0.78rem] text-muted" dir="ltr">
                    {q.ref}
                  </small>
                </span>
              </Td>
              <Td className="whitespace-nowrap max-xl:hidden">
                <WhenCell q={q} />
              </Td>
              <Td className="whitespace-nowrap">
                <ReceivedCell q={q} />
              </Td>
              <Td className="whitespace-nowrap">
                <span className="grid justify-items-start gap-[3px]">
                  <StagePill stage={q.stage} />
                  <WhenAlt q={q} />
                </span>
              </Td>
              <Td>
                <Assignee person={q.assignee} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function WhenCell({ q }) {
  const t = useTranslations("inquiries");
  const d = useDates();
  if (q.stage === "scheduled" && q.schedule)
    return (
      <span className="grid leading-tight">
        <span className="font-semibold text-violet">{d.relDay(q.schedule.date)}</span>
        <small className="text-[0.82rem] text-muted">{q.schedule.time ? d.time(q.schedule.date, q.schedule.time) : t(`slotsShort.${q.schedule.slot}`)}</small>
      </span>
    );
  if (q.kind === "viewing" && q.preferredDate)
    return (
      <span className="grid leading-tight" title={t(`slots.${q.timeSlot}`)}>
        <span>{d.day(q.preferredDate)}</span>
        <small className="text-[0.82rem] text-muted">{t(`slotsShort.${q.timeSlot}`)}</small>
      </span>
    );
  return <span className="text-muted">—</span>;
}

/** Below 1280px the viewing date column folds under the status */
function WhenAlt({ q }) {
  const t = useTranslations("inquiries");
  const d = useDates();
  if (q.stage === "scheduled" && q.schedule) return <small className="hidden text-[0.8rem] text-violet max-xl:block">{d.booked(q.schedule)}</small>;
  if (q.stage !== "closed" && q.kind === "viewing" && q.preferredDate)
    return <small className="hidden text-[0.8rem] text-muted max-xl:block">{t("prefShort", { date: d.day(q.preferredDate) })}</small>;
  return null;
}

function ReceivedCell({ q }) {
  const t = useTranslations("inquiries");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const late = isLate(q, now);
  const at = new Date(q.createdAt);
  return (
    <span className="grid leading-tight" title={format.dateTime(at, { dateStyle: "medium", timeStyle: "short" })}>
      <span className={cn(late && "font-semibold text-warning")}>{format.relativeTime(at, now)}</span>
      <small className={cn("text-[0.82rem]", late ? "font-semibold text-warning" : "text-muted")}>{late ? t("noReply") : format.dateTime(at, { day: "numeric", month: "short" })}</small>
    </span>
  );
}

function Assignee({ person }) {
  const t = useTranslations("inquiries.d");
  if (!person)
    return (
      <span title={t("unassigned")} className="block size-7 rounded-full border-[1.5px] border-dashed border-line-2">
        <span className="sr-only">{t("unassigned")}</span>
      </span>
    );
  return (
    <span title={person.name}>
      <Avatar name={person.name} className="size-7 text-[11px]" />
      <span className="sr-only">{person.name}</span>
    </span>
  );
}

// ---------------------------------------------------------------- cards (narrow screens)

function InquiryCards({ items, onOpen }) {
  const t = useTranslations("inquiries");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const d = useDates();
  return (
    <div className="hidden gap-2.5 p-3 max-[880px]:grid">
      {items.map((q) => (
        <button
          key={q.id}
          type="button"
          onClick={() => onOpen(q.id)}
          className={cn("grid gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-start transition-colors hover:bg-surface-2", q.stage === "new" && "border-s-[3px] border-s-gold")}
        >
          <span className="flex items-start justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2.5">
              <Avatar name={q.client.name} className="size-7 text-[11px]" />
              <span className="grid min-w-0 leading-tight">
                <b className="truncate font-semibold">
                  <bdi>{q.client.name}</bdi>
                </b>
                <small className="truncate text-[0.84rem] text-muted">{q.property}</small>
              </span>
            </span>
            <StagePill stage={q.stage} />
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.82rem] text-muted">
            <span>{t(`kind.${q.kind}`)}</span>
            <span className="font-mono" dir="ltr">
              {q.ref}
            </span>
            <span className={cn(isLate(q, now) && "font-semibold text-warning")}>{format.relativeTime(new Date(q.createdAt), now)}</span>
            {q.stage === "scheduled" && q.schedule && <span className="text-violet">{d.booked(q.schedule)}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
