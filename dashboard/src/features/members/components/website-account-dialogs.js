"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useSetMemberPassword, useUnlockMember } from "../hooks/use-members";

// Website accounts (tam.com.qa): unlock after 8 wrong passwords, and set a new password for a visitor
// who called because they forgot theirs (the website's "Forgot password?" sends them to the team).

/** Unlock sign-in now instead of waiting the 10 minutes. `member` null = closed. */
export function UnlockDialog({ member, onClose }) {
  const t = useTranslations();
  const errorMessage = useErrorMessage();
  const mutation = useUnlockMember();
  if (!member) return null;

  const close = () => {
    mutation.reset();
    onClose();
  };
  const confirm = () =>
    mutation.mutate(member.id, {
      onSuccess: () => {
        toast.success(t("members.unlock.done", { name: member.name }));
        close();
      },
      onError: (error) => toast.error(errorMessage(error)),
    });

  return (
    <Dialog open onClose={close} title={t("members.unlock.title", { name: member.name })} description={t("members.unlock.body")} closeLabel={t("common.close")}>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={close} disabled={mutation.isPending}>
          {t("common.cancel")}
        </Button>
        <Button onClick={confirm} loading={mutation.isPending}>
          {t("members.unlock.submit")}
        </Button>
      </div>
    </Dialog>
  );
}

/** Set a new password (8+ characters); it also unlocks the account and signs it out everywhere. */
export function SetPasswordDialog({ member, onClose }) {
  const t = useTranslations();
  const errorMessage = useErrorMessage();
  const mutation = useSetMemberPassword();
  const schema = z.object({ password: z.string().min(8, t("members.setPassword.tooShort")).max(72) });
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { password: "" } });

  useEffect(() => {
    if (member) form.reset({ password: "" });
  }, [member, form]);
  if (!member) return null;

  const close = () => {
    mutation.reset();
    onClose();
  };
  const submit = form.handleSubmit(({ password }) =>
    mutation.mutate(
      { id: member.id, password },
      {
        onSuccess: () => {
          toast.success(t("members.setPassword.done", { name: member.name }));
          close();
        },
        onError: (error) => {
          if (error?.code === "WEAK_PASSWORD") form.setError("password", { message: t("members.setPassword.tooShort") });
          else toast.error(errorMessage(error));
        },
      },
    ),
  );

  return (
    <Dialog open onClose={close} title={t("members.setPassword.title", { name: member.name })} description={t("members.setPassword.body")} closeLabel={t("common.close")}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label={t("members.setPassword.label")} error={form.formState.errors.password?.message} htmlFor="member-new-password">
          <Input id="member-new-password" type="text" autoComplete="off" dir="ltr" {...form.register("password")} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close} disabled={mutation.isPending}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            {t("members.setPassword.submit")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
