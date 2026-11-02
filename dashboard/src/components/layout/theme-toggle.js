"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FEATURES } from "@/lib/features";

// Light / dark: "system" (the computer's setting, the default), "light" or "dark", kept per browser.
const KEY = "app.theme";
const ORDER = ["system", "light", "dark"];
const ICONS = { system: Monitor, light: Sun, dark: Moon };

/** Runs before the page paints (see the root layout): applies the saved theme. */
export const THEME_SCRIPT = FEATURES.darkMode
  ? `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`
  : `document.documentElement.dataset.theme="light"`;

function apply(theme) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

export const THEMES = ORDER;
const CHANGED = "app-theme-change";

/** [theme, choose(theme)]: the saved theme, kept in step between the top bar and My account */
export function useTheme() {
  const [theme, setTheme] = useState("system");
  useEffect(() => {
    const read = () => {
      try {
        const saved = localStorage.getItem(KEY);
        setTheme(saved === "light" || saved === "dark" ? saved : "system");
      } catch {}
    };
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);
  const choose = (next) => {
    apply(next);
    try {
      if (next === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {}
    setTheme(next);
    window.dispatchEvent(new Event(CHANGED));
  };
  return [theme, choose];
}

/** The top bar's button: system -> light -> dark. Hidden when the project has no dark mode. */
export function ThemeToggle({ className }) {
  const t = useTranslations("theme");
  const [theme, choose] = useTheme();
  if (!FEATURES.darkMode) return null;
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
  const Icon = ICONS[theme];
  return (
    <Button
      variant="secondary"
      size="icon"
      className={className}
      aria-label={t("label", { theme: t(theme) })}
      tooltip={t("label", { theme: t(theme) })}
      onClick={() => choose(next)}
    >
      <Icon strokeWidth={1.6} />
    </Button>
  );
}
