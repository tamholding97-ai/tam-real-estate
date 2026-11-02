"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, Download, Search } from "lucide-react";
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
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuth } from "@/features/auth/auth-provider";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUrlParams } from "@/hooks/use-url-params";
import { membersService } from "@/services/members.service";
import { useClientSummary, useMembers } from "../hooks/use-members";
import { ClientDrawer } from "./client-drawer";
import { ClientStatePill } from "./client-parts";

const VIEWS = ["all", "active", "locked", "disabled"];
const SORTS = { createdAt: "desc", name: "asc", requests: "desc", lastLogin: "desc" };

/**
 * Clients (the website accounts), as in the prototype: four figures, views with counts (all, active,
 * locked, disabled), search and sort, a table that turns into cards on phones, and CSV. A row opens the
 * client's drawer.
 */
export function ClientsView() {
  const { can } = useAuth();
  const t = useTranslations("clients");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const { get, set } = useUrlParams();
  const view = VIEWS.includes(get("view")) ? get("view") : "all";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [exporting, setExporting] = useState(false);
  const { page, setPage, pageSize, setPageSize, resetPage } = usePagination("clients", 20);
  const term = useDebouncedValue(search.trim(), 250);
  const query = { account: view, search: term || undefined, sortBy: sort, sortDir: SORTS[sort] };
  const { data, isPending, isError, error, isFetching, refetch } = useMembers({ ...query, page, pageSize });
  const summary = useClientSummary();

  const exportCsv = async () => {
    setExporting(true);
    try {
      await membersService.exportCsv(query);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };
  const open = (id) => set({ open: id });
  const stats = summary.data && [
    ["total", summary.data.total],
    ["month", summary.data.newThisMonth],
    ["active", summary.data.activeLast30Days],
    ["locked", summary.data.lockedOrDisabled],
  ];

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          (can("data.export") && (
            <Button variant="secondary" onClick={exportCsv} loading={exporting} disabled={!data?.total}>
            <Download aria-hidden />
            {tc("exportCsv")}
          </Button>
          ))
        }
      />

      {stats && (
        <div className="mb-5 flex flex-wrap gap-2.5">
          {stats.map(([key, value]) => (
            <div key={key} className="grid min-w-[130px] gap-0.5 rounded-2xl border border-line bg-surface px-4 py-3 max-sm:min-w-[calc(50%-5px)] max-sm:flex-1">
              <small className="caps !text-[0.72rem] font-bold text-muted [html[lang=ar]_&]:!text-[0.84rem]">{t(`stats.${key}`)}</small>
              <b className="font-display text-[1.6rem] font-normal tabular-nums text-ink">{format.number(value)}</b>
            </div>
          ))}
        </div>
      )}

      <Panel>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3 max-sm:px-4">
          <div className="scrollbar-none -mx-1 max-w-full overflow-x-auto px-1">
            <StatusTabs
              label={t("columns.status")}
              value={view}
              onChange={(value) => {
                set({ view: value === "all" ? null : value });
                resetPage();
              }}
              options={VIEWS.map((v) => ({
                value: v,
                label: (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    {t(`views.${v}`)}
                    <span className="min-w-5 rounded-full bg-surface-2 px-1.5 text-[0.74rem] tabular-nums text-muted">{summary.data?.counts?.[v] ?? "·"}</span>
                  </span>
                ),
              }))}
            />
          </div>
          <div className="flex-1" />
          {isFetching && !isPending && <Spinner />}
          <div className="relative w-[280px] max-md:w-full">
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
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              resetPage();
            }}
            aria-label={t("sort.label")}
            className="h-10 w-auto max-md:w-full"
          >
            {Object.keys(SORTS).map((s) => (
              <option key={s} value={s}>
                {t(`sort.${s}`)}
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
          <StateMessage icon={Search} title={t("empty")} description={t("emptyHint")} />
        ) : (
          <>
            <ClientTable items={data.items} onOpen={open} />
            <ClientCards items={data.items} onOpen={open} />
            <Pagination page={page} pageSize={pageSize} total={data.total} onPageChange={setPage} onPageSizeChange={setPageSize} />
          </>
        )}
      </Panel>

      <ClientDrawer id={get("open")} onClose={() => set({ open: null })} />
    </>
  );
}

function ClientTable({ items, onOpen }) {
  const t = useTranslations("clients");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  return (
    <div className="max-[760px]:hidden">
      <Table dense>
        <thead>
          <tr>
            <Th>{t("columns.client")}</Th>
            <Th>{t("columns.phone")}</Th>
            <Th>{t("columns.joined")}</Th>
            <Th>{t("columns.seen")}</Th>
            <Th className="text-end">{t("columns.requests")}</Th>
            <Th>{t("columns.status")}</Th>
          </tr>
        </thead>
        <tbody>
          {items.map((m) => (
            <tr
              key={m.id}
              tabIndex={0}
              onClick={() => onOpen(m.id)}
              onKeyDown={(e) => e.key === "Enter" && onOpen(m.id)}
              className="cursor-pointer transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
            >
              <Td>
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={m.name} />
                  <span className="grid min-w-0 leading-tight">
                    <b className="truncate font-semibold">
                      <bdi>{m.name}</bdi>
                    </b>
                    <small className="truncate text-[0.82rem] text-muted" dir="ltr">
                      {m.email}
                    </small>
                  </span>
                </span>
              </Td>
              <Td className="whitespace-nowrap">
                <span dir="ltr">{m.phone ?? "—"}</span>
              </Td>
              <Td className="whitespace-nowrap">
                <span className="grid leading-tight">
                  <span>{format.dateTime(new Date(m.createdAt), { day: "numeric", month: "short", year: "numeric" })}</span>
                  <small className="text-[0.82rem] text-muted">{t(m.locale === "ar" ? "webAr" : "webEn")}</small>
                </span>
              </Td>
              <Td className="whitespace-nowrap">{m.lastLoginAt ? format.relativeTime(new Date(m.lastLoginAt), now) : <span className="text-muted">{t("d.never")}</span>}</Td>
              <Td className="text-end tabular-nums">{format.number(m.requests ?? 0)}</Td>
              <Td>
                <ClientStatePill member={m} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function ClientCards({ items, onOpen }) {
  const t = useTranslations("clients");
  const format = useFormatter();
  return (
    <div className="hidden gap-2.5 p-3 max-[760px]:grid">
      {items.map((m) => (
        <button key={m.id} type="button" onClick={() => onOpen(m.id)} className="grid gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-start transition-colors hover:bg-surface-2">
          <span className="flex items-start justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2.5">
              <Avatar name={m.name} className="size-7 text-[11px]" />
              <span className="grid min-w-0 leading-tight">
                <b className="truncate font-semibold">
                  <bdi>{m.name}</bdi>
                </b>
                <small className="truncate text-[0.84rem] text-muted" dir="ltr">
                  {m.email}
                </small>
              </span>
            </span>
            <ClientStatePill member={m} />
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.82rem] text-muted">
            {m.phone && <span dir="ltr">{m.phone}</span>}
            <span>{t("requestsCount", { count: m.requests ?? 0 })}</span>
            <span>{format.dateTime(new Date(m.createdAt), { day: "numeric", month: "short", year: "numeric" })}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
