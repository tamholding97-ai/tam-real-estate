"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, Building2, MapPin, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SortableTh } from "@/components/ui/sortable-th";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { StatusTabs } from "@/components/ui/status-tabs";
import { Table, Td, Th } from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useAuth } from "@/features/auth/auth-provider";
import { STATUS_TONES, UNIT_STATUSES } from "../constants";
import { useProjects, useUnits, useUpdateUnit } from "../hooks/use-properties";
import { ProjectDialog } from "./project-dialog";
import { UnitDialog } from "./unit-dialog";

// Until Clients is built, only a unit nobody holds is switched here between available and reserved
const QUICK = ["available", "reserved"];

/** Properties: the projects with their occupancy, and the unit list (search, project, status). */
export function PropertiesView() {
  const t = useTranslations("properties");
  const { can } = useAuth();
  const canManage = can("properties.manage");
  const [editingProject, setEditingProject] = useState(null);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ProjectCards canManage={canManage} onEdit={setEditingProject} />
      <UnitsPanel canManage={canManage} />
      {editingProject && (
        <ProjectDialog project={editingProject} onClose={() => setEditingProject(null)} />
      )}
    </>
  );
}

function ProjectCards({ canManage, onEdit }) {
  const t = useTranslations("properties");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const { data, isPending, isError, error, refetch } = useProjects();
  if (isPending)
    return (
      <div className="grid h-48 place-items-center">
        <Spinner label={tc("loading")} />
      </div>
    );
  if (isError)
    return (
      <Panel className="mb-5">
        <StateMessage
          icon={AlertCircle}
          title={t("projects.loadFailed")}
          description={errorMessage(error)}
          action={
            <Button variant="secondary" onClick={() => refetch()}>
              {tc("retry")}
            </Button>
          }
        />
      </Panel>
    );
  return (
    <div className="mb-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {data.items.map((p) => (
        <Panel key={p.id} className="flex flex-col overflow-hidden">
          <div className="bg-paper relative aspect-[16/7]">
            {p.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- the website's own photo
              <img src={p.image} alt="" className="absolute inset-0 size-full object-cover" />
            ) : (
              <span className="text-muted absolute inset-0 grid place-items-center text-2xl font-semibold">
                {p.code}
              </span>
            )}
            <Badge tone="brand" className="absolute start-3 top-3 bg-white/90">
              {t(`kinds.${p.kind}`)}
            </Badge>
          </div>
          <div className="flex flex-1 flex-col gap-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-ink text-[15px] font-semibold">{p.name}</h2>
                <p className="text-muted mt-0.5 flex items-center gap-1 text-[13px]">
                  <MapPin className="size-3.5 shrink-0" aria-hidden />
                  {p.location}
                </p>
              </div>
              {canManage && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(p)}
                  aria-label={t("projects.editLabel", { name: p.name })}
                >
                  <Pencil className="size-4" />
                </Button>
              )}
            </div>
            <dl className="grid grid-cols-3 gap-2">
              {[
                [t("projects.units"), format.number(p.total)],
                [t("projects.occupied"), format.number(p.occupied)],
                [
                  t("projects.occupancy"),
                  p.occupancy == null ? "—" : `${format.number(p.occupancy)}%`,
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted text-[12px]">{label}</dt>
                  <dd className="text-ink text-lg font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="bg-paper h-2 overflow-hidden rounded-full" role="presentation">
              <div
                className="bg-brand h-full rounded-full"
                style={{ width: `${p.occupancy ?? 0}%` }}
              />
            </div>
            <p className="text-muted text-[13px]">
              {p.mix.map((m) => `${t(`mix.${m.kind}`)} ${format.number(m.total)}`).join(" · ")}
            </p>
          </div>
        </Panel>
      ))}
    </div>
  );
}

function UnitsPanel({ canManage }) {
  const t = useTranslations("properties");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const { data: projects } = useProjects();
  const [projectId, setProjectId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({ by: "code", dir: "asc" });
  const [editing, setEditing] = useState(undefined); // undefined closed, null new, object edit
  const { page, setPage, pageSize, setPageSize, resetPage } = usePagination("units");
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data, isPending, isError, error, isFetching, refetch } = useUnits({
    projectId: projectId || undefined,
    status: status || undefined,
    search: debounced || undefined,
    sortBy: sort.by,
    sortDir: sort.dir,
    page,
    pageSize,
  });
  const update = useUpdateUnit();
  const onSort = (column) => {
    setSort((s) => ({ by: column, dir: s.by === column && s.dir === "asc" ? "desc" : "asc" }));
    resetPage();
  };
  const sortProps = { sort, onSort };
  const filtered = Boolean(projectId || status || debounced);
  const money = (v) => (v == null ? "—" : `QAR ${format.number(v)}`);
  const quickStatus = (unit, value) =>
    update.mutate(
      { id: unit.id, status: value },
      {
        onSuccess: () =>
          toast.success(
            t("units.statusChanged", { code: unit.code, status: t(`statuses.${value}`) }),
          ),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  return (
    <Panel>
      <PanelHeader
        title={t("units.title")}
        description={t("units.description")}
        actions={
          canManage && (
            <Button onClick={() => setEditing(null)}>
              <Plus className="size-4" aria-hidden />
              {t("units.add")}
            </Button>
          )
        }
      />
      <div className="border-line flex flex-wrap items-center gap-3 border-b px-5 py-3">
        <Input
          type="search"
          className="w-56"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            resetPage();
          }}
          placeholder={t("units.search")}
          aria-label={t("units.search")}
        />
        <StatusTabs
          label={t("units.project")}
          value={projectId}
          onChange={(v) => {
            setProjectId(v);
            resetPage();
          }}
          options={[
            { value: "", label: t("units.allProjects") },
            ...(projects?.items ?? []).map((p) => ({
              value: p.id,
              label: p.code,
              tooltip: p.name,
            })),
          ]}
        />
        <div className="ms-auto flex items-center gap-3">
          {isFetching && !isPending && <Spinner />}
          <Select
            className="w-44"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              resetPage();
            }}
            aria-label={t("units.status")}
          >
            <option value="">{t("units.allStatuses")}</option>
            {UNIT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {isPending ? (
        <div className="grid h-48 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      ) : isError ? (
        <StateMessage
          icon={AlertCircle}
          title={t("units.loadFailed")}
          description={errorMessage(error)}
          action={
            <Button variant="secondary" onClick={() => refetch()}>
              {tc("retry")}
            </Button>
          }
        />
      ) : data.items.length === 0 ? (
        <StateMessage
          icon={Building2}
          title={filtered ? t("units.emptyFiltered") : t("units.empty")}
          description={filtered ? undefined : t("units.emptyHint")}
        />
      ) : (
        <>
          <Table dense className="min-w-[860px]">
            <thead>
              <tr>
                <SortableTh column="code" {...sortProps}>
                  {t("units.columns.unit")}
                </SortableTh>
                <SortableTh column="project" {...sortProps}>
                  {t("units.columns.project")}
                </SortableTh>
                <Th>{t("units.columns.type")}</Th>
                <SortableTh column="size" {...sortProps} className="text-end">
                  {t("units.columns.size")}
                </SortableTh>
                <SortableTh column="rent" {...sortProps} className="text-end">
                  {t("units.columns.rent")}
                </SortableTh>
                <SortableTh column="status" {...sortProps}>
                  {t("units.columns.status")}
                </SortableTh>
                <Th>{t("units.columns.client")}</Th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((u) => (
                <tr
                  key={u.id}
                  onClick={(e) =>
                    canManage &&
                    !e.target.closest("button, select, input, [role=listbox]") &&
                    setEditing(u)
                  }
                  className={canManage ? "hover:bg-surface-2 cursor-pointer" : undefined}
                >
                  <Td className="font-medium" dir="ltr">
                    {u.code}
                  </Td>
                  <Td className="text-muted text-[13px]">{u.project.name}</Td>
                  <Td className="text-[13px]">
                    {t(`types.${u.type}`)}
                    {u.bedrooms != null && ` · ${t("units.beds", { n: u.bedrooms })}`}
                  </Td>
                  <Td className="text-end text-[13px] tabular-nums">
                    {u.sizeSqm == null ? "—" : t("units.sqm", { n: format.number(u.sizeSqm) })}
                  </Td>
                  <Td className="text-end text-[13px] whitespace-nowrap tabular-nums">
                    {u.rentMonthly ? (
                      money(u.rentMonthly)
                    ) : u.salePrice ? (
                      <span className="text-muted">
                        {t("units.sale", { price: money(u.salePrice) })}
                      </span>
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td>
                    {canManage && QUICK.includes(u.status) && !u.client ? (
                      <Select
                        className="h-8 w-36"
                        value={u.status}
                        onChange={(e) => quickStatus(u, e.target.value)}
                        aria-label={t("units.statusOf", { code: u.code })}
                        disabled={update.isPending}
                      >
                        {QUICK.map((s) => (
                          <option key={s} value={s}>
                            {t(`statuses.${s}`)}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Badge tone={STATUS_TONES[u.status]} dot>
                        {t(`statuses.${u.status}`)}
                      </Badge>
                    )}
                  </Td>
                  <Td className="text-muted text-[13px]">{u.client?.name ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={data.total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}
      {editing !== undefined && (
        <UnitDialog
          unit={editing}
          projects={projects?.items ?? []}
          onClose={() => setEditing(undefined)}
        />
      )}
    </Panel>
  );
}
