"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/layout/page-header";
import { useAuth } from "@/features/auth/auth-provider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

// The Admin team page's parts (the prototype's Admin Team): the people, their roles, and what each role can do
const TABS = [
  { key: "team", href: "/admins", permission: "users.view" },
  { key: "roles", href: "/admins/roles", permission: "roles.view" },
  { key: "permissions", href: "/admins/permissions", permission: "roles.view" },
];

/** "Admin team" with the tab's own description and actions, and the tabs under it */
export function TeamHeader({ tab, description, actions }) {
  const t = useTranslations("team");
  const { can } = useAuth();
  const tabs = TABS.filter((x) => can(x.permission));
  return (
    <>
      <PageHeader title={t("title")} description={description ?? t(`sub.${tab}`)} actions={actions} />
      {tabs.length > 1 && (
        <nav aria-label={t("title")} className="border-line bg-surface-3 mb-5 inline-flex flex-wrap gap-1 rounded-[14px] border p-1">
          {tabs.map((x) => (
            <Link
              key={x.key}
              href={x.href}
              aria-current={x.key === tab ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center rounded-[10px] px-4 text-[0.9rem] font-semibold transition-[color,background-color,box-shadow] duration-200",
                x.key === tab ? "bg-surface text-brand shadow-[0_6px_14px_-8px_rgb(6_48_74/0.45)]" : "text-ink-2 hover:text-ink",
              )}
            >
              {t(`tabs.${x.key}`)}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
