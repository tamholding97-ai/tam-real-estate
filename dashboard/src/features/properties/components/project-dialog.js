"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { useErrorMessage } from "@/hooks/use-error-message";
import { RecordStamp } from "@/components/ui/record-stamp";
import { useUpdateProject } from "../hooks/use-properties";

const KINDS = ["mixed", "residential", "managed"];
const MIX_KINDS = ["villas", "apartments", "retail"];
const whole = (v) => (v === "" ? NaN : Number(v));

/** A project's names, location, kind and units per kind (total and occupied: its occupancy). */
export function ProjectDialog({ project, onClose }) {
  const t = useTranslations("properties");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const save = useUpdateProject();
  const [v, setV] = useState({
    nameEn: project.nameEn,
    nameAr: project.nameAr,
    locationEn: project.locationEn,
    locationAr: project.locationAr,
    kind: project.kind,
    mix: project.mix.map((m) => ({
      kind: m.kind,
      total: String(m.total),
      occupied: String(m.occupied),
    })),
  });
  const [error, setError] = useState(null);
  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));
  const setMix = (i, key, value) =>
    setV((s) => ({ ...s, mix: s.mix.map((m, j) => (j === i ? { ...m, [key]: value } : m)) }));
  const unused = MIX_KINDS.filter((k) => !v.mix.some((m) => m.kind === k));

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    if (!v.nameEn.trim() || !v.nameAr.trim()) return setError(t("projects.nameRequired"));
    const mix = v.mix.map((m) => ({
      kind: m.kind,
      total: whole(m.total),
      occupied: whole(m.occupied),
    }));
    if (
      mix.some(
        (m) =>
          !Number.isInteger(m.total) ||
          !Number.isInteger(m.occupied) ||
          m.total < 0 ||
          m.occupied < 0,
      )
    )
      return setError(t("projects.mixNumbers"));
    if (mix.some((m) => m.occupied > m.total)) return setError(t("projects.mixOccupied"));
    save.mutate(
      { id: project.id, ...v, mix },
      {
        onSuccess: () => {
          toast.success(t("projects.saved"));
          onClose();
        },
        onError: (err) => setError(errorMessage(err)),
      },
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t("projects.editTitle", { name: project.name })}
      closeLabel={tc("close")}
      wide
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("projects.nameEn")} htmlFor="pj-name-en">
            <Input
              id="pj-name-en"
              dir="ltr"
              maxLength={120}
              value={v.nameEn}
              onChange={set("nameEn")}
            />
          </Field>
          <Field label={t("projects.nameAr")} htmlFor="pj-name-ar">
            <Input
              id="pj-name-ar"
              dir="rtl"
              lang="ar"
              maxLength={120}
              value={v.nameAr}
              onChange={set("nameAr")}
            />
          </Field>
          <Field label={t("projects.locationEn")} htmlFor="pj-loc-en">
            <Input
              id="pj-loc-en"
              dir="ltr"
              maxLength={120}
              value={v.locationEn}
              onChange={set("locationEn")}
            />
          </Field>
          <Field label={t("projects.locationAr")} htmlFor="pj-loc-ar">
            <Input
              id="pj-loc-ar"
              dir="rtl"
              lang="ar"
              maxLength={120}
              value={v.locationAr}
              onChange={set("locationAr")}
            />
          </Field>
          <Field label={t("projects.kind")} htmlFor="pj-kind">
            <Select id="pj-kind" value={v.kind} onChange={set("kind")}>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`kinds.${k}`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-ink mb-1 text-sm font-medium">{t("projects.mix")}</legend>
          <p className="text-muted -mt-1 mb-1 text-[13px]">{t("projects.mixHint")}</p>
          {v.mix.map((m, i) => (
            <div key={m.kind} className="grid grid-cols-[1fr_7rem_7rem_auto] items-end gap-2">
              <span className="text-ink pb-2.5 text-sm">{t(`mix.${m.kind}`)}</span>
              <Field label={t("projects.total")} htmlFor={`pj-${m.kind}-total`}>
                <Input
                  id={`pj-${m.kind}-total`}
                  type="number"
                  min={0}
                  dir="ltr"
                  value={m.total}
                  onChange={(e) => setMix(i, "total", e.target.value)}
                />
              </Field>
              <Field label={t("projects.occupied")} htmlFor={`pj-${m.kind}-occ`}>
                <Input
                  id={`pj-${m.kind}-occ`}
                  type="number"
                  min={0}
                  dir="ltr"
                  value={m.occupied}
                  onChange={(e) => setMix(i, "occupied", e.target.value)}
                />
              </Field>
              <Button
                variant="ghost"
                size="icon"
                className="text-danger hover:bg-danger-soft"
                onClick={() => setV((s) => ({ ...s, mix: s.mix.filter((_, j) => j !== i) }))}
                aria-label={t("projects.removeMix", { kind: t(`mix.${m.kind}`) })}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          {unused.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {unused.map((k) => (
                <Button
                  key={k}
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setV((s) => ({ ...s, mix: [...s.mix, { kind: k, total: "0", occupied: "0" }] }))
                  }
                >
                  <Plus className="size-4" aria-hidden />
                  {t(`mix.${k}`)}
                </Button>
              ))}
            </div>
          )}
        </fieldset>
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        {project?.stamp && <RecordStamp stamp={project.stamp} />}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {tc("cancel")}
          </Button>
          <Button type="submit" loading={save.isPending}>
            {tc("save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
