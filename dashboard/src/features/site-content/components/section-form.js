"use client";

import { useEffect, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, AlertTriangle, Check } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useErrorMessage } from "@/hooks/use-error-message";
import { cn } from "@/lib/cn";
import { useSaveSection, useSection } from "../hooks/use-site-content";
import { FieldList, setAt, validate } from "./fields";

/**
 * A settings-style website section (General Settings, About the Group, Contact & Working Hours, Link
 * Control): its parts with their fields, checked here and by the API, saved as one, with a save bar.
 * `def`: { key, title, sub, parts: [{ t, s, fields, note: (data, tools) => node, side: (tools) => node }], top: (data, t) => node }
 */
export function SectionForm({ def }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const errorMessage = useErrorMessage();
  const { data: section, isPending, isError, error, refetch } = useSection(def.key);
  const save = useSaveSection(def.key);
  const [draft, setDraft] = useState(null);
  const [errs, setErrs] = useState({});
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (section) setDraft(section.data);
  }, [section]);

  const header = <PageHeader title={t(def.title)} description={t(def.sub)} />;
  if (isPending || (section && !draft))
    return (
      <>
        {header}
        <div className="grid h-64 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      </>
    );
  if (isError)
    return (
      <>
        {header}
        <Panel>
          <StateMessage icon={AlertCircle} title={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
        </Panel>
      </>
    );

  const fields = def.parts.flatMap((p) => p.fields);
  const check = (d) => validate(fields, d, t);
  const onChange = (path, value) =>
    setDraft((d) => {
      const next = setAt(d, path, value);
      if (tried) setErrs(check(next));
      return next;
    });
  // Tools for a part's note and side button (e.g. Contact's "write the text from the table")
  const tools = { draft, setDraft: (d) => setDraft(d), t, format };
  const dirty = JSON.stringify(draft) !== JSON.stringify(section.data);
  const ctx = { ownerType: "site", ownerId: section.id };

  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    const found = check(draft);
    setErrs(found);
    if (Object.keys(found).length) {
      toast.error(t("fixFirst"));
      requestAnimationFrame(() => document.querySelector("[aria-invalid=true], [data-field-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    save.mutate(draft, { onSuccess: () => toast.success(t(def.saved)), onError: (err) => toast.error(errorMessage(err)) });
  };

  return (
    <>
      {header}
      <form onSubmit={submit} noValidate className="flex max-w-[980px] flex-col gap-5">
        {def.top?.(draft, t)}
        {def.parts.map((part, i) => (
          <Panel key={i} className="p-[22px] max-sm:p-4">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[1.2rem] text-ink [html[lang=ar]_&]:font-semibold">{t(part.t)}</h2>
                {part.s && <p className="mt-1 text-[0.88rem] text-muted">{t(part.s)}</p>}
              </div>
              {part.side?.(tools)}
            </div>
            {part.note?.(draft, tools)}
            <FieldList fields={part.fields} data={draft} onChange={onChange} errs={errs} ctx={ctx} idPrefix={def.key} />
          </Panel>
        ))}

        <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-[var(--shadow-float)] backdrop-blur">
          <p className={cn("text-[0.9rem]", dirty ? "font-semibold text-warning" : "text-muted")}>
            {dirty
              ? t("unsaved")
              : section.updatedBy
                ? t("lastSaved", { when: format.relativeTime(new Date(Math.min(Date.parse(section.updatedAt), now.getTime())), now), who: section.updatedBy })
                : t("lastSavedNobody", { when: format.relativeTime(new Date(Math.min(Date.parse(section.updatedAt), now.getTime())), now) })}
          </p>
          <div className="flex gap-2">
            {dirty && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setDraft(section.data);
                  setErrs({});
                  setTried(false);
                }}
              >
                {tc("discard")}
              </Button>
            )}
            <Button type="submit" size="sm" loading={save.isPending} disabled={!dirty}>
              <Check aria-hidden />
              {t("save")}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}

/** A warning line at the top of a part (maintenance on, hours text out of date) */
export function WarnLine({ children }) {
  return (
    <p className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-warning/30 bg-warning-soft px-3.5 py-3 text-[0.9rem] text-warning">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
