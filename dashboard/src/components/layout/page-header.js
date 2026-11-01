"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { findRoute } from "./nav-items";

/** The prototype's page head: an eyebrow pill (the menu section, or `eyebrow`), the title and actions. */
export function PageHeader({ title, description, actions, eyebrow }) {
  const t = useTranslations();
  const route = findRoute(usePathname());
  const section = eyebrow ?? (route?.group ? t(`nav.groups.${route.group}`) : t("brand.tagline"));
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-3">
      <div className="min-w-0 flex-[1_1_380px]">
        <p className="eyebrow">{section}</p>
        <h1 className="font-display mt-3 text-[clamp(1.8rem,1.3rem+1.4vw,2.5rem)] leading-[1.1] text-balance text-ink">{title}</h1>
        {description && <p className="mt-2 max-w-[72ch] text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}
