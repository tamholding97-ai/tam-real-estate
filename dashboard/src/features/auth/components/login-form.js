"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { AlertCircle, ArrowRight } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useLogin } from "../hooks/use-login";
import { TwoFactorStep } from "./two-factor-step";


function makeSchema(t) {
  return z.object({
    email: z.string().min(1, t("validation.required")).email(t("validation.email")),
    password: z.string().min(8, t("validation.passwordMin", { min: 8 })),
  });
}

export function LoginForm() {
  const t = useTranslations();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const login = useLogin();
  // After the password, when two-step verification is on: the code step
  const [challenge, setChallenge] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (values) =>
    login.mutate(values, {
      onSuccess: (result) => (result?.twoFactorRequired ? setChallenge(result) : router.replace("/dashboard")),
      onError: (error) => {
        // Branch on the error code, never on the message
        if (error.code === "INVALID_CREDENTIALS") {
          setError("password", { message: errorMessage(error) });
        } else {
          setError("root", { message: errorMessage(error) });
        }
      },
    });

  if (challenge) return <TwoFactorStep challenge={challenge} onRestart={() => setChallenge(null)} />;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-[13px]">
      <Field label={t("auth.email")} htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          dir="ltr"
          inputMode="email"
          autoComplete="username"
          placeholder="name@tam.com.qa"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
      </Field>
      <Field label={t("auth.password")} htmlFor="password" error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <Link
        href="/forgot-password"
        className="-mt-1 self-end text-[0.92rem] text-gold-ink underline underline-offset-4 hover:text-brand"
      >
        {t("auth.forgotLink")}
      </Link>

      {errors.root && (
        <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-3 py-2.5 text-[0.92rem] leading-snug text-danger">
          <AlertCircle className="mt-0.5 size-[18px] shrink-0" aria-hidden />
          {errors.root.message}
        </p>
      )}

      <Button type="submit" loading={login.isPending} className="w-full">
        {t("auth.signIn")}
        {!login.isPending && <ArrowRight className="rtl:-scale-x-100" aria-hidden />}
      </Button>
    </form>
  );
}
