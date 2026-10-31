"use client";

import { useTranslations } from "next-intl";
import { KeyRound, LockOpen, Pencil, ShieldOff, ToggleRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { statusTargets } from "./member-status-dialog";

export const STATUS_TONES = { active: "success", suspended: "danger", deactivated: "neutral", deleted: "neutral" };

/** Edit, turn off two-step verification, change status. Deleted (by the member): nothing to change. */
export function MemberActions({ member, onEdit, onStatus, onTwoFactorOff, onUnlock, onSetPassword }) {
  const t = useTranslations("members.actions");
  const icon = "size-4";
  if (member.status === "deleted") return null;
  const statusButton = statusTargets(member).length > 0 && (
    <Button variant="ghost" size="icon" onClick={onStatus} aria-label={t("changeStatusLabel", { name: member.name })} tooltip={t("changeStatus")}>
      <ToggleRight className={icon} />
    </Button>
  );
  if (member.status === "deactivated") return <div className="flex justify-end">{statusButton}</div>;
  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="icon" onClick={onEdit} aria-label={t("edit", { name: member.name })}>
        <Pencil className={icon} />
      </Button>
      {member.locked && onUnlock && (
        <Button variant="ghost" size="icon" onClick={onUnlock} aria-label={t("unlockLabel", { name: member.name })} tooltip={t("unlock")}>
          <LockOpen className={icon} />
        </Button>
      )}
      {onSetPassword && (
        <Button variant="ghost" size="icon" onClick={onSetPassword} aria-label={t("setPasswordLabel", { name: member.name })} tooltip={t("setPassword")}>
          <KeyRound className={icon} />
        </Button>
      )}
      {member.twoFactorEnabled && (
        <Button variant="ghost" size="icon" onClick={onTwoFactorOff} aria-label={t("twoFactorOffLabel", { name: member.name })} tooltip={t("twoFactorOff")}>
          <ShieldOff className={icon} />
        </Button>
      )}
      {statusButton}
    </div>
  );
}
