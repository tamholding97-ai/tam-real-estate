"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ExternalLink, KeyRound, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/features/auth/auth-provider";
import { ChangePasswordDialog } from "@/features/auth/components/change-password-dialog";
import { Link } from "@/i18n/navigation";
import { FEATURES } from "@/lib/features";
import { shortName } from "@/lib/initials";
import { WEBSITE_URL } from "@/lib/brand";

/** The signed-in admin in the top bar: opens a menu with Change password, Two-step verification, View website and Log out. */
export function UserMenu() {
  const t = useTranslations();
  const locale = useLocale();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [changing, setChanging] = useState(false);
  const menuId = useId();
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event) => ref.current && !ref.current.contains(event.target) && setOpen(false);
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-[11px] rounded-[11px] px-3 py-2.5 text-start text-[0.94rem] text-ink hover:bg-surface-3 focus-visible:bg-surface-3 focus-visible:outline-none [&>svg]:size-[18px] [&>svg]:shrink-0 [&>svg]:text-muted";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("auth.accountMenu")}
        className="flex items-center gap-[9px] rounded-full border border-line-2 bg-surface p-[3px] pe-3 text-ink transition-colors hover:border-brand max-[900px]:pe-[3px]"
      >
        <Avatar name={user?.name} className="size-7 text-[12px]" />
        <b dir="auto" className="whitespace-nowrap text-[0.9rem] font-semibold max-[900px]:hidden">{shortName(user?.name, locale)}</b>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="animate-rise absolute end-0 top-[calc(100%+10px)] z-[60] w-[270px] rounded-[18px] border border-line-2 bg-surface p-2 shadow-[var(--shadow-float)] [animation-duration:.25s]"
        >
          <div className="mb-1.5 border-b border-line px-2.5 pb-2.5 pt-2">
            <div className="flex min-w-0 items-center gap-[11px]">
              <Avatar name={user?.name} className="size-9 text-[15px]" />
              <span className="grid min-w-0 leading-tight">
                <b dir="auto" className="truncate text-start font-semibold">{user?.name}</b>
                <small className="truncate text-[0.84rem] text-muted" dir="ltr">
                  {user?.email}
                </small>
              </span>
            </div>
            {user?.role?.name && (
              <span className="mt-2.5 inline-flex rounded-full bg-brand px-2.5 py-0.5 text-[0.74rem] font-bold uppercase tracking-[0.06em] text-on-brand [html[lang=ar]_&]:text-[0.85rem]">
                {user.role.name}
              </span>
            )}
          </div>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              setChanging(true);
            }}
          >
            <KeyRound aria-hidden />
            {t("auth.changePassword.menu")}
          </button>
          <Link href="/account" role="menuitem" className={item} onClick={() => setOpen(false)}>
            <UserRound aria-hidden />
            {t("nav.items.myAccount")}
          </Link>
          {FEATURES.adminTwoFactor && (
            <Link href="/account/security" role="menuitem" className={item} onClick={() => setOpen(false)}>
              <ShieldCheck aria-hidden />
              {t("account.menu")}
              {user?.twoFactorEnabled && <span className="ms-auto text-xs font-semibold text-success">{t("account.on")}</span>}
            </Link>
          )}
          <a href={WEBSITE_URL} target="_blank" rel="noopener" role="menuitem" className={item} onClick={() => setOpen(false)}>
            <ExternalLink aria-hidden />
            {t("topbar.viewSite")}
          </a>
          <hr className="mx-1 my-1.5 border-line" />
          <button type="button" role="menuitem" className={`${item} !text-danger [&>svg]:!text-danger`} onClick={logout}>
            <LogOut className="rtl:rotate-180" aria-hidden />
            {t("nav.logOut")}
          </button>
        </div>
      )}

      <ChangePasswordDialog open={changing} onClose={() => setChanging(false)} />
    </div>
  );
}
