"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { AlertCircle, Download, Plus, Search, ShieldCheck, UserPlus, UserX } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { StatusTabs } from "@/components/ui/status-tabs";
import { Table, Td, Th } from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";
import { useAuth } from "@/features/auth/auth-provider";
import { useRoles } from "@/features/roles/hooks/use-roles";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUrlParams } from "@/hooks/use-url-params";
import { FEATURES } from "@/lib/features";
import { usersService } from "@/services/users.service";
import { useUsers } from "../hooks/use-users";
import { AddUserDialog } from "./add-user-dialog";
import { AdminDrawer } from "./admin-drawer";
import { InviteUserDialog } from "./invite-user-dialog";
import { StatusBadge } from "./status-badge";
import { TeamHeader } from "./team-header";

/**
 * The Admin team (the prototype's Admin Team page): everyone who can sign in to the dashboard, with their
 * role, job title, last sign-in and status. A row opens the admin's drawer (?open=) with their actions.
 */
export function UsersView() {
  const t = useTranslations();
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const { can, user: me } = useAuth();
  const canInvite = can("users.create");
  const canAddDirect = can("users.addDirect"); // super admin by default
  const canViewRoles = can("roles.view");
  const [exporting, setExporting] = useState(false);
  const { get, set } = useUrlParams();

  const [search, setSearch] = useState("");
  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState("");
  const { page, setPage, pageSize, setPageSize } = usePagination("admins");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search);

  const { data: roles = [] } = useRoles({ enabled: canViewRoles });
  const { data, isPending, isError, error, isFetching, refetch } = useUsers({ page, pageSize, search: debouncedSearch, roleId, status });
  const open = data?.items.find((u) => u.id === get("open")) ?? null;

  const resetPage = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await usersService.exportCsv();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = Boolean(debouncedSearch || roleId || status);
  const when = (iso) => (iso ? format.relativeTime(new Date(iso), new Date()) : t("users.never"));
  const roleBadge = (user) => user.role && <Badge tone={user.role.key === "super_admin" ? "violet" : "brand"}>{user.role.name}</Badge>;
  const person = (user) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={user.name} />
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 font-semibold">
          <bdi className="truncate">{user.name}</bdi>
          {user.id === me?.id && <Badge>{t("team.you")}</Badge>}
          {FEATURES.adminTwoFactor && user.twoFactorEnabled && (
            <Tooltip content={t("users.twoFactorOn")}>
              <ShieldCheck className="text-success size-3.5 shrink-0" aria-label={t("users.twoFactorOn")} />
            </Tooltip>
          )}
        </p>
        <p className="text-muted truncate text-[13px]" dir="ltr">
          {user.email}
        </p>
      </div>
    </div>
  );

  return (
    <>
      <TeamHeader
        tab="team"
        description={t("users.description")}
        actions={
          <div className="flex flex-wrap gap-2">
            {can("data.export") && (
              <Button variant="secondary" onClick={exportCsv} loading={exporting}>
                <Download className="size-4" aria-hidden />
                {t("common.exportCsv")}
              </Button>
            )}
            {canAddDirect && (
              <Button variant="secondary" onClick={() => setAddOpen(true)} tooltip={t("users.add.tooltip")}>
                <UserPlus className="size-4" aria-hidden />
                {t("users.add.button")}
              </Button>
            )}
            {canInvite && (
              <Button onClick={() => setInviteOpen(true)} tooltip={t("users.invite.tooltip")}>
                <Plus className="size-4" aria-hidden />
                {t("users.inviteButton")}
              </Button>
            )}
          </div>
        }
      />

      <Panel>
        <div className="border-line border-b px-5 pt-3 pb-3 max-sm:px-4">
          <StatusTabs
            label={t("users.fields.status")}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={["", "active", "invited", "suspended"].map((value) => ({
              value,
              label: value ? t(`users.status.${value}`) : t("users.allStatuses"),
              tooltip: t(`users.statusTooltips.${value || "all"}`),
            }))}
          />
        </div>
        <div className="border-line flex flex-wrap items-center gap-3 border-b px-5 py-4 max-sm:px-4">
          <div className="relative min-w-56 flex-1">
            <Search className="text-muted pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" aria-hidden />
            <Input type="search" value={search} onChange={resetPage(setSearch)} placeholder={t("users.searchPlaceholder")} aria-label={t("users.searchPlaceholder")} className="ps-9" />
          </div>
          {canViewRoles && (
            <Select value={roleId} onChange={resetPage(setRoleId)} aria-label={t("users.fields.role")} className="w-auto min-w-40">
              <option value="">{t("users.allRoles")}</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </Select>
          )}
          {isFetching && !isPending && <Spinner />}
        </div>

        {isPending ? (
          <div className="grid h-64 place-items-center">
            <Spinner label={t("common.loading")} />
          </div>
        ) : isError ? (
          <StateMessage icon={AlertCircle} title={t("users.loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{t("common.retry")}</Button>} />
        ) : data.items.length === 0 ? (
          <StateMessage
            icon={UserX}
            title={hasFilters ? t("users.emptyFiltered") : t("users.empty")}
            description={hasFilters ? t("users.emptyFilteredHint") : t("users.emptyHint")}
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setRoleId("");
                    setStatus("");
                    setPage(1);
                  }}
                >
                  {t("users.clearFilters")}
                </Button>
              ) : (
                canInvite && <Button onClick={() => setInviteOpen(true)}>{t("users.inviteButton")}</Button>
              )
            }
          />
        ) : (
          <>
            {/* Wide screens: the table; phones: one card per admin */}
            <div className="max-md:hidden">
              <Table>
                <thead>
                  <tr>
                    <Th>{t("team.col.person")}</Th>
                    <Th>{t("users.fields.role")}</Th>
                    <Th>{t("team.f.title")}</Th>
                    <Th>{t("users.fields.lastLogin")}</Th>
                    <Th>{t("users.fields.status")}</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((user) => (
                    <tr
                      key={user.id}
                      tabIndex={0}
                      onClick={() => set({ open: user.id })}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter" && e.key !== " ") return;
                        e.preventDefault();
                        set({ open: user.id });
                      }}
                      aria-label={t("team.open", { name: user.name })}
                      className="hover:bg-surface-2 focus-visible:bg-surface-2 cursor-pointer outline-none"
                    >
                      <Td>{person(user)}</Td>
                      <Td>{roleBadge(user)}</Td>
                      <Td className="text-ink-2">{user.title || "—"}</Td>
                      <Td className="text-muted whitespace-nowrap">{when(user.lastLoginAt)}</Td>
                      <Td>
                        <StatusBadge status={user.status} />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <ul className="divide-line grid divide-y md:hidden">
              {data.items.map((user) => (
                <li key={user.id}>
                  <button type="button" onClick={() => set({ open: user.id })} className="hover:bg-surface-2 grid w-full gap-2.5 px-4 py-3.5 text-start">
                    {person(user)}
                    <span className="flex flex-wrap items-center gap-2">
                      {roleBadge(user)}
                      <StatusBadge status={user.status} />
                      {user.title && <span className="text-muted text-[13px]">{user.title}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <Pagination page={page} pageSize={pageSize} total={data.total} onPageChange={setPage} onPageSizeChange={setPageSize} />
          </>
        )}
      </Panel>

      <AdminDrawer user={open} onClose={() => set({ open: null })} onChanged={refetch} />
      {canInvite && <InviteUserDialog open={inviteOpen} onClose={() => setInviteOpen(false)} />}
      {canAddDirect && <AddUserDialog open={addOpen} onClose={() => setAddOpen(false)} />}
    </>
  );
}
