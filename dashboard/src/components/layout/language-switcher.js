"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";

// Each language in its own name
const NAMES = { en: "EN", ar: "العربية" };

/** EN | العربية, the current one in bold. Not shown when the project has one language (i18n/routing.js). */
export function LanguageSwitcher({ className }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  if (routing.locales.length < 2) return null;
  return (
    <div role="group" aria-label={t("language")} aria-busy={pending || undefined} className={cn("inline-flex items-center gap-1 px-1.5 text-[0.86rem] text-muted", className)}>
      {routing.locales.map((l, i) => (
        <span key={l} className="contents">
          {i > 0 && <span aria-hidden>|</span>}
          <button
            type="button"
            lang={l}
            aria-pressed={l === locale}
            disabled={pending}
            onClick={() => l !== locale && startTransition(() => router.replace(pathname, { locale: l }))}
            className={cn(
              "rounded-lg px-1.5 py-1.5 tracking-[0.06em] transition-colors hover:text-gold-ink disabled:opacity-60",
              l === "ar" ? "font-[family-name:var(--font-plex-arabic)] text-[0.95rem]" : "font-[family-name:var(--font-jost)]",
              l === locale && "font-bold text-ink",
            )}
          >
            {NAMES[l] ?? l.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  );
}
