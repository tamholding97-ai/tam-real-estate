"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select, controlClass } from "@/components/ui/input";
import { useErrorMessage } from "@/hooks/use-error-message";
import { cn } from "@/lib/cn";
import { UNIT_STATUSES } from "../constants";
import { RecordStamp } from "@/components/ui/record-stamp";
import { useCreateUnit, useDeleteUnit, useUpdateUnit } from "../hooks/use-properties";

const TYPES = ["apartment", "villa", "retail", "fnb", "clinic", "sports", "drivethru", "office"];
const text = (v) => (v == null ? "" : String(v));
/** "" -> null, else the number (NaN when it isn't one) */
const num = (v) => (v.trim() === "" ? null : Number(v));

/** Add or edit a unit (null: a new one). */
export function UnitDialog({ unit, projects, onClose }) {
  const t = useTranslations("properties");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const create = useCreateUnit();
  const update = useUpdateUnit();
  const remove = useDeleteUnit();
  const [confirm, confirmDialog] = useConfirm();
  const [v, setV] = useState({
    projectId: unit?.project.id ?? projects[0]?.id ?? "",
    code: unit?.code ?? "",
    type: unit?.type ?? "apartment",
    bedrooms: text(unit?.bedrooms),
    sizeSqm: text(unit?.sizeSqm),
    rentMonthly: text(unit?.rentMonthly),
    salePrice: text(unit?.salePrice),
    status: unit?.status ?? "available",
    notes: unit?.notes ?? "",
  });
  const [error, setError] = useState(null);
  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    if (!v.code.trim()) return setError(t("units.codeRequired"));
    const payload = {
      projectId: v.projectId,
      code: v.code.trim(),
      type: v.type,
      bedrooms: num(v.bedrooms),
      sizeSqm: num(v.sizeSqm),
      rentMonthly: num(v.rentMonthly),
      salePrice: num(v.salePrice),
      status: v.status,
      notes: v.notes.trim(),
    };
    const numbers = [payload.bedrooms, payload.sizeSqm, payload.rentMonthly, payload.salePrice];
    if (numbers.some((n) => n != null && (!Number.isFinite(n) || n < 0)))
      return setError(t("units.numbers"));
    const done = {
      onSuccess: () => {
        toast.success(t(unit ? "units.saved" : "units.added", { code: payload.code }));
        onClose();
      },
      onError: (err) => setError(errorMessage(err)),
    };
    if (unit) update.mutate({ id: unit.id, ...payload }, done);
    else create.mutate(payload, done);
  };

  const del = async () => {
    if (
      !(await confirm({
        title: t("units.deleteTitle", { code: unit.code }),
        description: t("units.deleteText"),
        confirmLabel: t("units.delete"),
      }))
    )
      return;
    remove.mutate(unit.id, {
      onSuccess: () => {
        toast.success(t("units.deleted", { code: unit.code }));
        onClose();
      },
      onError: (err) => setError(errorMessage(err)),
    });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={unit ? t("units.editTitle", { code: unit.code }) : t("units.addTitle")}
      closeLabel={tc("close")}
      wide
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("units.project")} htmlFor="un-project">
            <Select id="un-project" value={v.projectId} onChange={set("projectId")}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("units.code")} htmlFor="un-code" hint={t("units.codeHint")}>
            <Input id="un-code" dir="ltr" maxLength={40} value={v.code} onChange={set("code")} />
          </Field>
          <Field label={t("units.columns.type")} htmlFor="un-type">
            <Select id="un-type" value={v.type} onChange={set("type")}>
              {TYPES.map((k) => (
                <option key={k} value={k}>
                  {t(`types.${k}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("units.status")} htmlFor="un-status" hint={t("units.statusHint")}>
            <Select id="un-status" value={v.status} onChange={set("status")}>
              {UNIT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`statuses.${s}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("units.bedrooms")} htmlFor="un-beds">
            <Input
              id="un-beds"
              type="number"
              min={0}
              max={20}
              dir="ltr"
              value={v.bedrooms}
              onChange={set("bedrooms")}
            />
          </Field>
          <Field label={t("units.sizeSqm")} htmlFor="un-size">
            <Input
              id="un-size"
              type="number"
              min={0}
              step="0.1"
              dir="ltr"
              value={v.sizeSqm}
              onChange={set("sizeSqm")}
            />
          </Field>
          <Field label={t("units.rentMonthly")} htmlFor="un-rent">
            <Input
              id="un-rent"
              type="number"
              min={0}
              step="100"
              dir="ltr"
              value={v.rentMonthly}
              onChange={set("rentMonthly")}
            />
          </Field>
          <Field label={t("units.salePrice")} htmlFor="un-sale">
            <Input
              id="un-sale"
              type="number"
              min={0}
              step="1000"
              dir="ltr"
              value={v.salePrice}
              onChange={set("salePrice")}
            />
          </Field>
          <Field label={t("units.notes")} htmlFor="un-notes" className="sm:col-span-2">
            <textarea
              id="un-notes"
              rows={2}
              maxLength={1000}
              className={cn(controlClass, "h-auto py-2")}
              value={v.notes}
              onChange={set("notes")}
            />
          </Field>
        </div>
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        {unit?.stamp && <RecordStamp stamp={unit.stamp} />}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {unit ? (
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-soft"
              onClick={del}
              loading={remove.isPending}
            >
              <Trash2 className="size-4" aria-hidden />
              {t("units.delete")}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              {tc("cancel")}
            </Button>
            <Button type="submit" loading={create.isPending || update.isPending}>
              {tc("save")}
            </Button>
          </div>
        </div>
      </form>
      {confirmDialog}
    </Dialog>
  );
}
