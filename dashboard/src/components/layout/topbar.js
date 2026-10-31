"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, Menu } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { WEBSITE_URL } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { GlobalSearch } from "./global-search";
import { LanguageSwitcher } from "./language-switcher";
import { NotificationsMenu } from "./notifications-menu";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

const iconButton =
  "grid size-10 shrink-0 place-items-center rounded-full border border-line-2 bg-surface text-brand transition-colors hover:border-brand hover:bg-brand hover:text-on-brand";

/** The prototype's top bar: search, then View website, language, theme, notifications and the account. */
export function Topbar({ onMenu }) {
  const t = useTranslations();
  const [scrolled, setScrolled] = useState(false);

  // The line under the bar shows once the page scrolls under it
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex min-h-[70px] items-center gap-3 border-b border-transparent bg-topbar px-8 py-3 backdrop-blur-[14px] backdrop-saturate-[1.3] transition-colors max-[760px]:min-h-[62px] max-[760px]:gap-2 max-[760px]:px-4",
        scrolled && "border-line",
      )}
    >
      <button type="button" className={cn(iconButton, "rail:hidden")} onClick={onMenu} aria-label={t("common.openMenu")}>
        <Menu className="size-[18px]" strokeWidth={1.6} />
      </button>
      <Link href="/dashboard" aria-label={t("brand.name")} className="hidden shrink-0 min-[761px]:max-rail:block">
        {/* eslint-disable-next-line @next/next/no-img-element -- small local files */}
        <img src="/img/logo.webp" alt="" width={440} height={252} className="logo-light h-[34px] w-auto" />
        {/* eslint-disable-next-line @next/next/no-img-element -- small local files */}
        <img src="/img/white.webp" alt="" width={440} height={252} className="logo-dark h-[34px] w-auto" />
      </Link>

      <GlobalSearch />

      <div className="ms-auto flex items-center gap-2">
        <a href={WEBSITE_URL} target="_blank" rel="noopener" aria-label={t("topbar.viewSite")} title={t("topbar.viewSite")} className={cn(iconButton, "max-[420px]:hidden")}>
          <ExternalLink className="size-[18px]" strokeWidth={1.6} />
        </a>
        <LanguageSwitcher className="max-[900px]:hidden" />
        <ThemeToggle className="size-10 max-[420px]:hidden" />
        <NotificationsMenu />
        <UserMenu />
      </div>
    </header>
  );
}
