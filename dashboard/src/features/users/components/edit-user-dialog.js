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
import { Input, Select } from "@/components/ui/input";
import { useAuth } from "@/features/auth/auth-provider";
import { useRoles } from "@/features/roles/hooks/use-roles";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUpdateUser } from "../hooks/use-users";
import { inviteToast } from "./invite-toast";
import { PROFILE_EMPTY, ProfileFields, profileSchema } from "./profile-fields";

const FIELD_ERRORS = { EMAIL_ALREADY_EXISTS: "email", INVALID_EMAIL: "email" };

const FIELDS = ["name", "email", "roleId", "nameAr", "titleEn", "titleAr", "phone"];
const valuesOf = (user) => ({ name: user.name, email: user.email, roleId: user.roleId ?? "", nameAr: user.nameAr, titleEn: user.titleEn, titleAr: user.titleAr, phone: user.phone });

/**
 * Edit an admin: name, email, role (not your own), Arabic name, job title and phone. An invited admin with
 * a new email gets the invite there.
 */
export function EditUserDialog({ user, onClose }) {
  const t = useTranslations();
  const errorMessage = useErrorMessage();
  const update = useUpdateUser();
  const { user: me } = useAuth();
  const { data: roles = [] } = useRoles({ enabled: Boolean(user) });
  const self = user?.id === me?.id;

  const schema = z.object({
    name: z.string().trim().min(2, t("validation.required")),
    email: z.string().trim().min(1, t("validation.required")).email(t("validation.email")),
    roleId: z.string(),
    ...profileSchema(t),
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: "", email: "", roleId: "", ...PROFILE_EMPTY } });

  useEffect(() => {
    if (user) reset(valuesOf(user));
  }, [user, reset]);

  const close = () => {
    update.reset();
    onClose();
  };

  const onSubmit = (values) => {
    const before = valuesOf(user);
    const changes = Object.fromEntries(FIELDS.filter((k) => (k === "email" ? values.email.toLowerCase() !== before.email.toLowerCase() : values[k] !== before[k])).map((k) => [k, values[k]]));
    if (self || !changes.roleId) delete changes.roleId;
    if (!Object.keys(changes).length) return close();
    update.mutate(
      { id: user.id, ...changes },
      {
        onSuccess: (saved) => {
          if (saved.inviteDelivery) inviteToast(t, saved);
          else toast.success(t("users.edit.saved", { name: saved.name }));
          close();
        },
        onError: (error) => setError(FIELD_ERRORS[error.code] ?? "root", { message: errorMessage(error) }),
      },
    );
  };

  return (
    <Dialog
      open={Boolean(user)}
      onClose={close}
      title={t("users.edit.title")}
      description={user?.status === "invited" ? t("users.edit.invitedHint") : t("users.edit.description")}
      closeLabel={t("common.close")}
      wide
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Field label={t("users.fields.name")} htmlFor="edit-user-name" error={errors.name?.message}>
          <Input id="edit-user-name" autoComplete="off" aria-invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label={t("users.fields.email")} htmlFor="edit-user-email" error={errors.email?.message}>
          <Input id="edit-user-email" type="email" dir="ltr" autoComplete="off" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label={t("users.fields.role")} htmlFor="edit-user-role" hint={self ? t("team.self") : undefined}>
          <Select id="edit-user-role" disabled={self} {...register("roleId")}>
            {roles
              .filter((role) => role.isActive || role.id === user?.roleId)
              .map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
          </Select>
        </Field>
        <ProfileFields register={register} errors={errors} idPrefix="edit-user" />
        {errors.root && (
          <p role="alert" className="text-sm text-danger">
            {errors.root.message}
          </p>
        )}
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={close} disabled={update.isPending}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={update.isPending} disabled={!isDirty}>
            {t("common.saveChanges")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
