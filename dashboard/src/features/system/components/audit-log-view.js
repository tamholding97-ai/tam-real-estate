"use client";

import { Fragment, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ChevronDown, Download, History, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FilterPanel, FiltersButton, useFilters } from "@/components/ui/filter-panel";
import { Input, Select } from "@/components/ui/input";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { Table, Td, Th } from "@/components/ui/table";
import { useAuth } from "@/features/auth/auth-provider";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useErrorMessage } from "@/hooks/use-error-message";
import { cn } from "@/lib/cn";
import { systemService } from "@/services/system.service";
import { useAuditActions, useAuditLog, useAuditPeople } from "../hooks/use-system";

// The prototype's areas (pages/activity-log.js); the API works out each entry's area from its action
const AREAS = ["inquiries", "chat", "clients", "properties", "downloads", "content", "media", "settings", "team", "account"];
const NO_FILTERS = { action: "", dateFrom: "", dateTo: "" };
const show = (v) => (v === null || v === undefined || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

/**
 * The activity log, as in the prototype: every change in the dashboard, newest first, as "who did what"
 * with its area. Search, area and person filters (dates and the exact action under Filters); a row
 * opens its before / after and where it came from.
 */
export function AuditLogView() {
  const { can } = useAuth();
  const t = useTranslations("auditLog");
  const tc = useTranslations("common");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const errorMessage = useErrorMessage();
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const [userId, setUserId] = useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [openId, setOpenId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const { page, setPage, pageSize, setPageSize, resetPage } = usePagination("audit-log");
  const filters = useFilters(NO_FILTERS, { onChange: resetPage });
  const query = { search: debounced || undefined, area: area || undefined, userId: userId || undefined, ...filters.applied };
  const { data, isPending, isError, error, isFetching, refetch } = useAuditLog({ ...query, page, pageSize });
  const { data: actions } = useAuditActions();
  const { data: people } = useAuditPeople();
  const f = filters.filters;

  const exportCsv = async () => {
    setExporting(true);
    try {
      await systemService.auditLogCsv(query);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };
  // "Edited a property" (the action's phrase; its code when there's none yet)
  const what = (r) => (t.has(`a.${r.action}`) ? t(`a.${r.action}`) : r.action);
  const exact = (iso) => format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });
  const ago = (iso) => format.relativeTime(new Date(Math.min(Date.parse(iso), now.getTime())), now);
  const who = (r) =>
    r.by ? (
      <span className="flex min-w-0 items-center gap-2.5">
        <Avatar name={r.by.name} />
        <span className="grid min-w-0 leading-tight">
          <bdi className="truncate font-medium">{r.by.name}</bdi>
          <small className="text-muted truncate text-[12px]">{r.by.removed ? t("removed") : r.by.role}</small>
        </span>
      </span>
    ) : (
      <span className="text-muted">{t("system")}</span>
    );
  const pick = (setter) => (e) => {
    setter(e.target.value);
    resetPage();
  };

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("data.export") && (
            <Button variant="secondary" onClick={exportCsv} loading={exporting} disabled={!data?.total}>
              <Download className="size-4" aria-hidden />
              {tc("exportCsv")}
            </Button>
          )
        }
      />
      <Panel>
        <div className="border-line flex flex-wrap items-center gap-2.5 border-b px-5 py-3 max-sm:px-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="text-muted pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" aria-hidden />
            <Input type="search" value={search} onChange={pick(setSearch)} placeholder={t("search")} aria-label={t("search")} className="h-10 ps-9" />
          </div>
          <Select value={area} onChange={pick(setArea)} aria-label={t("areaLabel")} className="h-10 w-auto">
            <option value="">{t("areaAll")}</option>
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {t(`areas.${a}`)}
              </option>
            ))}
          </Select>
          <Select value={userId} onChange={pick(setUserId)} aria-label={t("whoLabel")} className="h-10 w-auto max-w-[220px]">
            <option value="">{t("whoAll")}</option>
            {(people?.items ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          {isFetching && !isPending && <Spinner />}
          <FiltersButton open={filters.open} onToggle={filters.toggle} count={filters.activeCount} controls="audit-filters" />
        </div>
        <FilterPanel id="audit-filters" open={filters.open} onClear={filters.clear} canClear={filters.activeCount > 0}>
          <Field label={t("from")} htmlFor="af-from">
            <Input id="af-from" type="date" value={f.dateFrom} max={f.dateTo || undefined} onChange={filters.set("dateFrom")} />
          </Field>
          <Field label={t("to")} htmlFor="af-to">
            <Input id="af-to" type="date" value={f.dateTo} min={f.dateFrom || undefined} onChange={filters.set("dateTo")} />
          </Field>
          <Field label={t("exactAction")} htmlFor="af-action">
            <Select id="af-action" value={f.action} onChange={filters.set("action")}>
              <option value="">{t("allActions")}</option>
              {(actions?.items ?? []).map((a) => (
                <option key={a} value={a}>
                  {t.has(`a.${a}`) ? t(`a.${a}`) : a}
                </option>
              ))}
            </Select>
          </Field>
        </FilterPanel>

        {isPending ? (
          <div className="grid h-48 place-items-center">
            <Spinner label={tc("loading")} />
          </div>
        ) : isError ? (
          <StateMessage icon={AlertCircle} title={t("loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
        ) : data.items.length === 0 ? (
          <StateMessage icon={History} title={t("empty")} />
        ) : (
          <>
            {/* Wide screens: the table; phones: one card per entry */}
            <div className="max-md:hidden">
              <Table>
                <thead>
                  <tr>
                    <Th>{t("cols.when")}</Th>
                    <Th>{t("cols.who")}</Th>
                    <Th>{t("cols.what")}</Th>
                    <Th>{t("cols.area")}</Th>
                    <Th className="w-px">
                      <span className="sr-only">{t("details")}</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => {
                    const open = openId === r.id;
                    return (
                      <Fragment key={r.id}>
                        <tr
                          className="hover:bg-surface-2 cursor-pointer"
                          onClick={() => setOpenId(open ? null : r.id)}
                          tabIndex={0}
                          aria-expanded={open}
                          onKeyDown={(e) => {
                            if (e.key !== "Enter" && e.key !== " ") return;
                            e.preventDefault();
                            setOpenId(open ? null : r.id);
                          }}
                        >
                          <Td className="whitespace-nowrap">
                            <span className="grid leading-tight" title={exact(r.at)}>
                              <span>{ago(r.at)}</span>
                              <small className="text-muted text-[12px]">{exact(r.at)}</small>
                            </span>
                          </Td>
                          <Td className="max-w-[240px]">{who(r)}</Td>
                          <Td className="max-w-[460px]">
                            <span className="grid leading-snug">
                              <span className="text-ink">{what(r)}</span>
                              {r.summary && (
                                // The span keeps the page's alignment; the bdi keeps an English summary readable in Arabic
                                <span className="text-muted truncate text-[13px]" title={r.summary}>
                                  <bdi>{r.summary}</bdi>
                                </span>
                              )}
                            </span>
                          </Td>
                          <Td>
                            <Badge>{t(`areas.${r.area}`)}</Badge>
                          </Td>
                          <Td>
                            <ChevronDown className={cn("text-muted size-4 transition-transform", open && "rotate-180")} aria-hidden />
                          </Td>
                        </tr>
                        {open && (
                          <tr className="bg-paper/40">
                            <td colSpan={5} className="border-line border-b px-5 py-3">
                              <Details r={r} t={t} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </Table>
            </div>
            <ul className="divide-line grid divide-y md:hidden">
              {data.items.map((r) => {
                const open = openId === r.id;
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => setOpenId(open ? null : r.id)} aria-expanded={open} className="hover:bg-surface-2 grid w-full gap-2 px-4 py-3.5 text-start">
                      <span className="flex items-center justify-between gap-3">
                        {who(r)}
                        <small className="text-muted shrink-0 text-[12px]">{ago(r.at)}</small>
                      </span>
                      <span className="text-ink text-[0.92rem]">{what(r)}</span>
                      {r.summary && (
                        <span className="text-muted truncate text-[13px]">
                          <bdi>{r.summary}</bdi>
                        </span>
                      )}
                      <span>
                        <Badge>{t(`areas.${r.area}`)}</Badge>
                      </span>
                    </button>
                    {open && (
                      <div className="bg-paper/40 px-4 pb-3">
                        <Details r={r} t={t} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <Pagination page={page} pageSize={pageSize} total={data.total} onPageChange={setPage} onPageSizeChange={setPageSize} />
          </>
        )}
      </Panel>
    </>
  );
}

/** An entry's before / after and where it came from (the action's code, the record, IP and browser) */
function Details({ r, t }) {
  return (
    <div className="grid gap-2 text-[12.5px]">
      {r.changes && (
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr className="text-muted">
                <th className="pe-6 text-start font-medium">{t("field")}</th>
                <th className="pe-6 text-start font-medium">{t("before")}</th>
                <th className="text-start font-medium">{t("after")}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(r.changes).map(([field, [before, after]]) => (
                <tr key={field}>
                  <td className="pe-6 font-mono">{field}</td>
                  <td className="text-muted max-w-xs truncate pe-6" title={show(before)}>
                    {show(before)}
                  </td>
                  <td className="text-ink max-w-xs truncate" title={show(after)}>
                    {show(after)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-muted [overflow-wrap:anywhere]" dir="ltr">
        {[r.action, r.entityType && `${r.entityType}${r.entityId ? ` ${r.entityId}` : ""}`, r.by?.email, r.ip, r.userAgent].filter(Boolean).join(" · ")}
      </p>
    </div>
  );
}
