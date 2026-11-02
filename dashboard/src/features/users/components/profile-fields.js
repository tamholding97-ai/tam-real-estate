"use client";

import { z } from "zod";
import { useTranslations } from "next-intl";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export const PROFILE_EMPTY = { nameAr: "", titleEn: "", titleAr: "", phone: "" };

/** The optional profile: Arabic name, job title in both languages, phone (the API checks the same) */
export const profileSchema = (t) => ({
  nameAr: z.string().trim().max(100),
  titleEn: z.string().trim().max(80),
  titleAr: z.string().trim().max(80),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((v) => v === "" || (/^\+?[\d\s()-]{7,}$/.test(v) && v.replace(/\D/g, "").length >= 7), t("team.vPhone")),
});

/** An admin's Arabic name, job title and phone, in a form using react-hook-form's `register` */
export function ProfileFields({ register, errors, idPrefix }) {
  const t = useTranslations("team");
  const field = (name, label, props = {}) => (
    <Field label={label} htmlFor={`${idPrefix}-${name}`} error={errors[name]?.message}>
      <Input id={`${idPrefix}-${name}`} autoComplete="off" aria-invalid={!!errors[name]} {...props} {...register(name)} />
    </Field>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {field("nameAr", t("f.nameAr"), { dir: "rtl", lang: "ar", maxLength: 100 })}
      {field("phone", t("f.phone"), { type: "tel", dir: "ltr", maxLength: 30 })}
      {field("titleEn", t("f.titleEn"), { maxLength: 80 })}
      {field("titleAr", t("f.titleAr"), { dir: "rtl", lang: "ar", maxLength: 80 })}
    </div>
  );
}
