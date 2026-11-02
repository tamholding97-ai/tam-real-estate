"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, KeyRound, Monitor, Moon, Sun } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useTheme, THEMES } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { useAuth } from "@/features/auth/auth-provider";
import { ChangePasswordDialog } from "@/features/auth/components/change-password-dialog";
import {
  PROFILE_EMPTY,
  ProfileFields,
  profileSchema,
} from "@/features/users/components/profile-fields";
import { useErrorMessage } from "@/hooks/use-error-message";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FEATURES } from "@/lib/features";
import { authService } from "@/services/auth.service";

const ICONS = { system: Monitor, light: Sun, dark: Moon };
const valuesOf = (u) => ({
  name: u?.name ?? "",
  nameAr: u?.nameAr ?? "",
  titleEn: u?.titleEn ?? "",
  titleAr: u?.titleAr ?? "",
  phone: u?.phone ?? "",
});

/** A card with a title, as on the prototype's My account */
function Card({ title, aside, children }) {
  return (
    <Panel className="p-[22px] max-sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-ink text-[1.2rem] [html[lang=ar]_&]:font-semibold">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </Panel>
  );
}

/** A pill tray choice (theme, language) */
function Choice({ label, options, value, onChange }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="border-line bg-surface-3 inline-flex flex-wrap gap-1 rounded-[14px] border p-1"
    >
      {options.map(([v, text, Icon]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3.5 text-[0.88rem] font-semibold transition-[color,background-color,box-shadow] duration-200",
            value === v
              ? "bg-surface text-brand shadow-[0_6px_14px_-8px_rgb(6_48_74/0.45)]"
              : "text-ink-2 hover:text-ink",
          )}
        >
          {Icon && <Icon className="size-4" aria-hidden />}
          {text}
        </button>
      ))}
    </div>
  );
}

/**
 * My account (the prototype's My account): your name, Arabic name, job title and phone; your password;
 * the theme and the dashboard's language. Your email and role are changed on the Admin team page.
 */
export function MyAccountView() {
  const t = useTranslations();
  const errorMessage = useErrorMessage();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const { user, refresh } = useAuth();
  const [theme, chooseTheme] = useTheme();
  const [changing, setChanging] = useState(false);
  const [saving, setSaving] = useState(false);

  const schema = z.object({
    name: z.string().trim().min(2, t("validation.required")).max(120),
    ...profileSchema(t),
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: "", ...PROFILE_EMPTY } });
  useEffect(() => {
    if (user) reset(valuesOf(user));
  }, [user, reset]);

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      await authService.updateMe(values);
      await refresh();
      toast.success(t("me.saved"));
    } catch (e) {
      setError("root", { message: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title={t("me.title")} description={t("me.sub")} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card
          title={t("me.profile")}
          aside={
            user?.role && (
              <Badge tone={user.role.key === "super_admin" ? "violet" : "brand"}>
                {user.role.name}
              </Badge>
            )
          }
        >
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("users.fields.name")} htmlFor="me-name" error={errors.name?.message}>
                <Input
                  id="me-name"
                  autoComplete="name"
                  maxLength={120}
                  aria-invalid={!!errors.name}
                  {...register("name")}
                />
              </Field>
              <Field label={t("team.f.email")} htmlFor="me-email" hint={t("me.emailHint")}>
                <Input
                  id="me-email"
                  value={user?.email ?? ""}
                  readOnly
                  dir="ltr"
                  className="bg-surface-2"
                />
              </Field>
            </div>
            <ProfileFields register={register} errors={errors} idPrefix="me" />
            {errors.root && (
              <p role="alert" className="text-danger text-sm">
                {errors.root.message}
              </p>
            )}
            <div>
              <Button type="submit" size="sm" loading={saving} disabled={!isDirty}>
                <Check aria-hidden />
                {t("common.saveChanges")}
              </Button>
            </div>
          </form>
        </Card>

        <div className="grid gap-5">
          <Card title={t("me.password")}>
            <p className="text-muted mb-4 text-[0.9rem]">{t("me.passwordHint")}</p>
            <Button size="sm" variant="secondary" onClick={() => setChanging(true)}>
              <KeyRound aria-hidden />
              {t("me.change")}
            </Button>
          </Card>

          <Card title={t("me.prefs")}>
            <div className="grid gap-5">
              {FEATURES.darkMode && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-ink font-semibold">{t("me.theme")}</p>
                    <p className="text-muted text-[0.86rem]">{t("me.themeHint")}</p>
                  </div>
                  <Choice
                    label={t("me.theme")}
                    value={theme}
                    onChange={chooseTheme}
                    options={THEMES.map((k) => [k, t(`theme.${k}`), ICONS[k]])}
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-ink font-semibold">{t("me.language")}</p>
                  <p className="text-muted text-[0.86rem]">{t("me.languageHint")}</p>
                </div>
                <Choice
                  label={t("me.language")}
                  value={locale}
                  onChange={(l) =>
                    l !== locale && startTransition(() => router.replace(pathname, { locale: l }))
                  }
                  options={[
                    ["en", "English"],
                    ["ar", "العربية"],
                  ]}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
      <ChangePasswordDialog open={changing} onClose={() => setChanging(false)} />
    </>
  );
}
