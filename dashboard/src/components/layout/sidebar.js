"use client";

import { useTranslations } from "next-intl";
import { LogOut, UserRound, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/features/auth/auth-provider";
import { cn } from "@/lib/cn";
import { NAV_GROUPS } from "./nav-items";

/**
 * The prototype's side menu ("rail"): navy, with the white TAM logo, the menu in its sections, the
 * signed-in admin and sign out at the foot. Below 1180px it slides in over the page.
 */
export function Sidebar({ open, onClose, badges = {} }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { user, logout, can, isSuperAdmin } = useAuth();
  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((item) => (item.superAdmin ? isSuperAdmin : can(item.permission))) })).filter(
    (g) => g.items.length > 0,
  );
  const iconButton =
    "grid size-8 shrink-0 place-items-center rounded-full border border-rail-line text-rail-ink transition-colors hover:border-rail-pill hover:bg-rail-pill hover:text-rail-pill-ink";

  return (
    <aside
      aria-label={t("nav.label")}
      className={cn(
        "prism-top fixed inset-y-0 start-0 z-50 flex w-[264px] flex-col bg-[linear-gradient(180deg,var(--color-rail-2)_0%,var(--color-rail)_46%)] text-rail-ink transition-transform duration-500 ease-soft",
        // Below the rail breakpoint it is a drawer: off screen until opened
        !open && "max-rail:-translate-x-[102%] max-rail:rtl:translate-x-[102%]",
        open && "max-rail:shadow-[var(--shadow-float)]",
      )}
    >
      <div className="flex items-center justify-between gap-2.5 px-[22px] pb-[18px] pt-6">
        <Link href="/dashboard" onClick={onClose} className="grid gap-2 text-rail-ink" aria-label={t("brand.name")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local file */}
          <img src="/img/white.webp" alt={t("brand.name")} width={440} height={252} className="h-[46px] w-auto" />
          <span className="caps !text-[0.68rem] !tracking-[0.26em] text-rail-ink-2 [html[lang=ar]_&]:!text-[0.84rem]">{t("brand.tagline")}</span>
        </Link>
        <button type="button" onClick={onClose} aria-label={t("common.closeMenu")} className={cn(iconButton, "size-10 rail:hidden")}>
          <X className="size-[18px]" />
        </button>
      </div>

      <nav aria-label={t("nav.label")} className="scrollbar-thin flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4 pt-1">
        {groups.map(({ group, items }) => (
          <div key={group ?? "top"}>
            {group && (
              <p className="caps px-3 pb-[7px] pt-[18px] !text-[0.66rem] !tracking-[0.22em] text-rail-ink-2 [html[lang=ar]_&]:!text-[0.82rem]">
                {t(`nav.groups.${group}`)}
              </p>
            )}
            <ul className="grid gap-0.5">
              {items.map(({ key, href, icon: Icon, badge }) => {
                const count = badge ? badges[badge] ?? 0 : 0;
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={key}>
                    <Link
                      href={href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.95rem] font-medium transition-colors duration-200",
                        active
                          ? "bg-rail-pill font-semibold text-rail-pill-ink shadow-[0_12px_26px_-16px_rgb(0_0_0/0.6)]"
                          : "text-rail-ink-2 hover:bg-rail-hover hover:text-rail-ink",
                      )}
                    >
                      <Icon className="size-[19px] shrink-0" strokeWidth={1.6} aria-hidden />
                      <span className="truncate">{t(`nav.items.${key}`)}</span>
                      {count > 0 && (
                        <span
                          className={cn(
                            "ms-auto grid h-[21px] min-w-[22px] place-items-center rounded-full px-[7px] text-[0.74rem] font-bold tabular-nums",
                            active ? "bg-rail-pill-ink text-rail-pill" : "bg-gold text-on-gold",
                          )}
                          aria-label={t(`nav.badges.${badge}`, { count })}
                        >
                          {count > 99 ? "99+" : count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="grid gap-3 border-t border-rail-line px-4 pb-[18px] pt-3.5">
        <div className="flex min-w-0 items-center gap-[11px] rounded-[14px] bg-rail-hover p-2">
          <Avatar name={user?.name} className="size-7 text-[12px]" />
          <span className="grid min-w-0 flex-1 leading-tight">
            <b dir="auto" className="truncate text-start text-[0.92rem] font-semibold">{user?.name}</b>
            <small className="truncate text-[0.78rem] text-rail-ink-2">{user?.role?.name}</small>
          </span>
          <Link href="/account/security" onClick={onClose} aria-label={t("nav.items.myAccount")} title={t("nav.items.myAccount")} className={iconButton}>
            <UserRound className="size-[15px]" />
          </Link>
          <button type="button" onClick={logout} aria-label={t("nav.logOut")} title={t("nav.logOut")} className={iconButton}>
            <LogOut className="size-[15px] rtl:rotate-180" />
          </button>
        </div>
        <a
          href="https://sayndtech.com"
          target="_blank"
          rel="noopener"
          className="caps flex items-center justify-center gap-[9px] !text-[0.66rem] !tracking-[0.2em] text-rail-ink-2 [html[lang=ar]_&]:!text-[0.8rem]"
        >
          <span>{t("nav.madeBy")}</span>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small local file */}
          <img src="/img/saynd.webp" alt="sayndtech" width={560} height={194} className="h-[18px] w-auto" />
        </a>
      </div>
    </aside>
  );
}
