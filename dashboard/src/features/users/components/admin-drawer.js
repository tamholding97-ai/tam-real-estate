"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Info, KeyRound, Mail, MailPlus, Pencil, Phone, ShieldOff, Trash2, UserCheck, UserX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Drawer, DrawerSection } from "@/components/ui/drawer";
import { useAuth } from "@/features/auth/auth-provider";
import { useErrorMessage } from "@/hooks/use-error-message";
import { FEATURES } from "@/lib/features";
import { usersService } from "@/services/users.service";
import { useRemoveUser, useResendInvite, useUpdateUser } from "../hooks/use-users";
import { EditUserDialog } from "./edit-user-dialog";
import { inviteToast } from "./invite-toast";
import { SetPasswordDialog } from "./set-password-dialog";
import { RecordStamp } from "@/components/ui/record-stamp";
import { StatusBadge } from "./status-badge";

/**
 * One admin (the prototype's Admin Team drawer): contact, account details and the actions their
 * permissions allow: edit, new password, turn off two-step verification, resend the invite, suspend or
 * reactivate, remove. Nobody can suspend, demote or remove themselves; the API keeps one Super Admin.
 */
export function AdminDrawer({ user, onClose, onChanged }) {
  const t = useTranslations();
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const { can, user: me, isSuperAdmin } = useAuth();
  const [confirm, confirmDialog] = useConfirm();
  const update = useUpdateUser();
  const resend = useResendInvite();
  const remove = useRemoveUser();
  // Opened from the drawer, so drawn inside it (above it)
  const [editing, setEditing] = useState(null);
  const [settingPassword, setSettingPassword] = useState(null);
  if (!user) return null;

  const self = user.id === me?.id;
  const name = user.name;
  const onError = (err) => toast.error(errorMessage(err));
  const when = (iso) => (iso ? format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" }) : t("users.never"));

  const toggleSuspend = async () => {
    const next = user.status === "suspended" ? "active" : "suspended";
    const key = next === "suspended" ? "adminSuspend" : "adminReactivate";
    if (!(await confirm({ title: t(`confirm.${key}.title`, { name }), description: t(`confirm.${key}.description`), confirmLabel: t(`confirm.${key}.button`) }))) return;
    update.mutate({ id: user.id, status: next }, { onSuccess: () => toast.success(t(next === "suspended" ? "users.suspended" : "users.reactivated", { name })), onError });
  };
  const removeAdmin = async () => {
    if (!(await confirm({ title: t("team.removeQ", { name }), description: t("team.removeP"), confirmLabel: t("team.remove") }))) return;
    remove.mutate(user.id, {
      onSuccess: (r) => {
        toast.success(r.unassigned ? t("team.removedN", { name, n: r.unassigned }) : t("team.removed", { name }));
        onClose();
      },
      onError,
    });
  };
  const resetTwoFactor = async () => {
    if (!(await confirm({ title: t("users.resetTwoFactor.title", { name }), description: t("users.resetTwoFactor.description"), confirmLabel: t("users.resetTwoFactor.confirm") }))) return;
    try {
      await usersService.resetTwoFactor(user.id);
      toast.success(t("users.resetTwoFactor.done", { name }));
      onChanged();
    } catch (err) {
      onError(err);
    }
  };

  const canEdit = can("users.edit");
  const canSuspend = can("users.suspend") && !self;
  const actions = [
    canEdit && (
      <Button key="edit" size="sm" variant="secondary" onClick={() => setEditing(user)}>
        <Pencil aria-hidden />
        {t("team.edit")}
      </Button>
    ),
    can("users.addDirect") && !self && (
      <Button key="pw" size="sm" variant="secondary" onClick={() => setSettingPassword(user)}>
        <KeyRound aria-hidden />
        {t("team.newPassword")}
      </Button>
    ),
    FEATURES.adminTwoFactor && isSuperAdmin && user.twoFactorEnabled && !self && (
      <Button key="2fa" size="sm" variant="secondary" onClick={resetTwoFactor} tooltip={t("users.resetTwoFactor.tooltip")}>
        <ShieldOff aria-hidden />
        {t("team.twoFactorOff")}
      </Button>
    ),
    can("users.create") && user.status === "invited" && (
      <Button
        key="invite"
        size="sm"
        variant="secondary"
        loading={resend.isPending}
        onClick={() => resend.mutate(user.id, { onSuccess: (saved) => inviteToast(t, saved), onError })}
        tooltip={t("users.resendInviteTooltip")}
      >
        <MailPlus aria-hidden />
        {t("users.resendInvite")}
      </Button>
    ),
    canSuspend && user.status !== "invited" && (
      <Button key="suspend" size="sm" variant="secondary" loading={update.isPending} onClick={toggleSuspend}>
        {user.status === "suspended" ? <UserCheck aria-hidden /> : <UserX aria-hidden />}
        {user.status === "suspended" ? t("users.reactivate") : t("users.suspend")}
      </Button>
    ),
    canSuspend && (
      <Button key="remove" size="sm" variant="ghost" className="text-danger hover:bg-danger-soft ms-auto" loading={remove.isPending} onClick={removeAdmin}>
        <Trash2 aria-hidden />
        {t("team.remove")}
      </Button>
    ),
  ].filter(Boolean);

  const row = (label, value) => (
    <div className="contents">
      <dt className="text-muted">{label}</dt>
      <dd className="text-ink min-w-0 [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );

  return (
    <Drawer
      open
      onClose={onClose}
      title={<bdi>{name}</bdi>}
      meta={
        <>
          {user.role && <Badge tone={user.role.key === "super_admin" ? "violet" : "brand"}>{user.role.name}</Badge>}
          <StatusBadge status={user.status} />
          {self && <Badge>{t("team.you")}</Badge>}
        </>
      }
      footer={actions.length ? <div className="flex w-full flex-wrap items-center gap-2">{actions}</div> : null}
      closeLabel={t("common.close")}
    >
      <DrawerSection title={t("team.d.contact")}>
        <div className="border-line bg-surface-2 grid gap-2.5 rounded-2xl border p-4">
          <a href={`mailto:${user.email}`} className="text-ink hover:text-accent flex min-w-0 items-center gap-2.5" aria-label={`${t("team.f.email")}: ${user.email}`}>
            <Mail className="text-muted size-4 shrink-0" aria-hidden />
            <span className="truncate" dir="ltr">
              {user.email}
            </span>
          </a>
          {user.phone && (
            <a href={`tel:${user.phone.replace(/[^\d+]/g, "")}`} className="text-ink hover:text-accent flex items-center gap-2.5" aria-label={`${t("team.f.phone")}: ${user.phone}`}>
              <Phone className="text-muted size-4 shrink-0" aria-hidden />
              <span dir="ltr">{user.phone}</span>
            </a>
          )}
        </div>
      </DrawerSection>

      <DrawerSection title={t("team.d.account")}>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-[0.92rem]">
          {row(t("team.f.title"), user.title || "—")}
          {user.nameAr && row(t("team.f.nameAr"), <bdi dir="rtl">{user.nameAr}</bdi>)}
          {row(t("team.d.added"), user.createdBy ? t("team.d.addedBy", { when: when(user.createdAt), who: user.createdBy }) : when(user.createdAt))}
          {row(t("users.fields.lastLogin"), when(user.lastLoginAt))}
          {FEATURES.adminTwoFactor && row(t("team.d.twoFactor"), t(user.twoFactorEnabled ? "team.d.on" : "team.d.off"))}
          {row(t("team.d.open"), user.openRequests)}
        </dl>
        <RecordStamp stamp={user.stamp} created={false} className="mt-3" />
      </DrawerSection>

      {self && (
        <p className="border-line bg-surface-2 text-ink-2 flex items-start gap-2.5 rounded-[14px] border px-3.5 py-3 text-[0.9rem]">
          <Info className="text-brand mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{t("team.self")}</span>
        </p>
      )}
      {confirmDialog}
      {canEdit && <EditUserDialog user={editing} onClose={() => setEditing(null)} />}
      {can("users.addDirect") && <SetPasswordDialog user={settingPassword} onClose={() => setSettingPassword(null)} />}
    </Drawer>
  );
}
