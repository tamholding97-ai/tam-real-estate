"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ArrowDown, ArrowUp, Check, Download, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { Switch } from "@/components/ui/switch";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUrlParams } from "@/hooks/use-url-params";
import { cn } from "@/lib/cn";
import { RecordStamp } from "@/components/ui/record-stamp";
import { useLists, useSaveList } from "../hooks/use-lists";

// The lists, as in the prototype (js/lists.js): where each is used and what its counts mean
const LISTS = [
  "ptype",
  "loc",
  "amen",
  "slot",
  "interest",
  "cat",
  "sector",
  "partner",
  "album",
  "outcome",
];
const DASHBOARD_ONLY = new Set(["outcome"]);
const USE = {
  ptype: "prop",
  loc: "prop",
  amen: "prop",
  slot: "req",
  outcome: "req",
  cat: "art",
  sector: "co",
  partner: "ptn",
  album: "gal",
};

const toDraft = (items) =>
  items.map(({ code, en, ar, isActive, used }) => ({ code, en, ar, isActive, used }));
const clean = (items) =>
  items.map(({ code, en, ar, isActive }) => ({
    ...(code && { code }),
    en: en.trim(),
    ar: ar.trim(),
    isActive,
  }));

/**
 * Drop-down Lists, as in the prototype: the lists down the side, the chosen one's choices (English and
 * Arabic label, code, how often it's used, on / off, order, remove when unused), saved as one.
 */
/** A list's last save: the newest change among its choices (they're saved together) */
const lastChange = (items) =>
  items?.reduce((last, i) => (i.stamp?.updatedAt && (!last || i.stamp.updatedAt > last.updatedAt) ? i.stamp : last), null) ?? null;

export function ListsView() {
  const t = useTranslations("lists");
  const tc = useTranslations("common");
  const ts = useTranslations("siteContent");
  const errorMessage = useErrorMessage();
  const { get, set } = useUrlParams();
  const lists = useLists();
  const [confirm, confirmDialog] = useConfirm();
  const sel = LISTS.includes(get("list")) ? get("list") : "ptype";
  const [draft, setDraft] = useState(null);
  const [errs, setErrs] = useState({});
  const save = useSaveList(sel);
  const saved = lists.data?.[sel];

  useEffect(() => {
    if (saved) setDraft(toDraft(saved));
    setErrs({});
  }, [saved, sel]);

  const dirty =
    Boolean(saved && draft) &&
    JSON.stringify(clean(draft)) !== JSON.stringify(clean(toDraft(saved)));

  const choose = async (key) => {
    if (key === sel) return;
    if (
      dirty &&
      !(await confirm({
        title: t("leaveQ"),
        description: t("leaveP", { list: t(`l.${sel}`) }),
        confirmLabel: t("leave"),
      }))
    )
      return;
    set({ list: key });
  };
  const change = (i, patch) => setDraft((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i, step) =>
    setDraft((d) => {
      const next = [...d];
      [next[i], next[i + step]] = [next[i + step], next[i]];
      return next;
    });
  const submit = () => {
    const found = {};
    draft.forEach((x, i) => {
      if (!x.en.trim() || !x.ar.trim()) found[i] = { en: !x.en.trim(), ar: !x.ar.trim() };
    });
    setErrs(found);
    if (Object.keys(found).length) return toast.error(t("vBoth"));
    if (!draft.some((x) => x.isActive)) return toast.error(t("vOne"));
    save.mutate(clean(draft), {
      onSuccess: () => toast.success(t("saved", { list: t(`l.${sel}`) })),
      onError: (e) => toast.error(errorMessage(e)),
    });
  };
  const exportLists = () => {
    const out = Object.fromEntries(
      LISTS.map((k) => [
        k,
        (lists.data?.[k] ?? [])
          .filter((i) => i.isActive)
          .map(({ code, en, ar }) => ({ code, en, ar })),
      ]),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }),
    );
    a.download = "dropdown-lists.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const header = (
    <PageHeader
      title={t("title")}
      description={t("sub")}
      actions={
        <Button variant="secondary" onClick={exportLists} disabled={!lists.data}>
          <Download aria-hidden />
          {t("export")}
        </Button>
      }
    />
  );
  if (lists.isPending || (lists.data && !draft))
    return (
      <>
        {header}
        <div className="grid h-64 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      </>
    );
  if (lists.isError)
    return (
      <>
        {header}
        <Panel>
          <StateMessage
            icon={AlertCircle}
            title={t("loadFailed")}
            description={errorMessage(lists.error)}
            action={
              <Button variant="secondary" onClick={() => lists.refetch()}>
                {tc("retry")}
              </Button>
            }
          />
        </Panel>
      </>
    );

  return (
    <>
      {header}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(240px,290px)_1fr]">
        <Panel className="p-2 lg:sticky lg:top-24">
          <nav
            aria-label={t("title")}
            className="grid gap-0.5 max-lg:grid-cols-2"
          >
            {LISTS.map((k) => (
              <button
                key={k}
                type="button"
                aria-current={k === sel ? "true" : undefined}
                onClick={() => choose(k)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-[14px] px-3.5 py-2.5 text-start transition-colors",
                  k === sel ? "bg-brand-soft text-brand" : "text-ink hover:bg-surface-2",
                )}
              >
                <span className="grid min-w-0">
                  <b className="truncate text-[0.94rem] font-semibold">{t(`l.${k}`)}</b>
                  <small className="text-muted text-[0.78rem]">
                    {t(DASHBOARD_ONLY.has(k) ? "dash" : "web")}
                  </small>
                </span>
                <span
                  className="bg-surface-3 text-ink-2 rounded-full px-2 py-0.5 text-[0.78rem] font-semibold tabular-nums"
                  title={t("activeN", { n: lists.data[k].filter((i) => i.isActive).length })}
                >
                  {lists.data[k].filter((i) => i.isActive).length}
                </span>
              </button>
            ))}
          </nav>
        </Panel>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel className="p-[22px] max-sm:p-4">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-ink text-[1.25rem] [html[lang=ar]_&]:font-semibold">
                  {t(`l.${sel}`)}
                </h2>
                <p className="text-muted mt-1 text-[0.88rem]">{t(`h.${sel}`)}</p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setDraft((d) => [...d, { en: "", ar: "", isActive: true, used: 0 }])}
              >
                <Plus aria-hidden />
                {t("add")}
              </Button>
            </div>

            {draft.length === 0 ? (
              <p className="text-muted py-4">{t("empty")}</p>
            ) : (
              <ol className="grid gap-3">
                {draft.map((x, i) => {
                  const n = i + 1;
                  const used = x.code ? (x.used ?? 0) : 0;
                  return (
                    <li
                      key={x.code ?? `new-${i}`}
                      className={cn(
                        "border-line bg-surface rounded-2xl border p-3.5",
                        !x.isActive && "bg-surface-2",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-muted mt-2.5 w-5 shrink-0 text-center text-[0.85rem] font-semibold tabular-nums">
                          {n}
                        </span>
                        <div
                          className={cn(
                            "grid min-w-0 flex-1 gap-2.5 sm:grid-cols-2",
                            !x.isActive && "opacity-70",
                          )}
                        >
                          {["en", "ar"].map((l) => (
                            <div key={l} className="relative">
                              <Input
                                value={x[l]}
                                onChange={(e) => change(i, { [l]: e.target.value })}
                                maxLength={60}
                                lang={l}
                                dir={l === "ar" ? "rtl" : "ltr"}
                                aria-label={`${t("item", { n })} · ${ts(l)}`}
                                aria-invalid={Boolean(errs[i]?.[l])}
                                className={cn("h-10", l === "ar" ? "pl-12" : "pr-12")}
                              />
                              <span
                                className={cn(
                                  "text-muted pointer-events-none absolute top-1/2 -translate-y-1/2 text-[0.7rem] font-bold tracking-wide",
                                  l === "ar" ? "left-3" : "right-3",
                                )}
                              >
                                {l.toUpperCase()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 ps-8">
                        <span className="flex min-w-0 flex-wrap items-center gap-2.5">
                          <code
                            dir="ltr"
                            title={t("codeHint")}
                            className="bg-surface-3 text-ink-2 rounded-md px-1.5 py-0.5 text-[0.8rem]"
                          >
                            {x.code || t("newCode")}
                          </code>
                          {USE[sel] && x.code && (
                            <span className="text-muted text-[0.84rem]">
                              {t(`use.${USE[sel]}`, { n: used })}
                            </span>
                          )}
                        </span>
                        <span className="text-ink-2 ms-auto inline-flex items-center gap-2 text-[0.85rem]">
                          <Switch
                            checked={x.isActive}
                            onChange={(v) => change(i, { isActive: v })}
                            label={`${t("active")} · ${t("item", { n })}`}
                          />
                          {t("active")}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => move(i, -1)}
                            disabled={i === 0}
                            aria-label={t("moveUp", { n })}
                          >
                            <ArrowUp />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => move(i, 1)}
                            disabled={i === draft.length - 1}
                            aria-label={t("moveDown", { n })}
                          >
                            <ArrowDown />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-danger hover:bg-danger-soft"
                            onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}
                            disabled={used > 0}
                            tooltip={used > 0 ? t("inUse") : undefined}
                            aria-label={t("remove", { n })}
                          >
                            <Trash2 />
                          </Button>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            <p className="text-muted mt-4 text-[0.86rem]">{t("codeNote")}</p>
          </Panel>

          <div className="border-line bg-surface/95 sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-[var(--shadow-float)] backdrop-blur">
            <div>
              <p className={cn("text-[0.9rem]", dirty ? "text-warning font-semibold" : "text-muted")}>
                {ts(dirty ? "unsaved" : "clean")}
              </p>
              <RecordStamp stamp={lastChange(saved)} created={false} className="mt-0.5" />
            </div>
            <div className="flex gap-2">
              {dirty && (
                <Button variant="secondary" size="sm" onClick={() => setDraft(toDraft(saved))}>
                  {tc("discard")}
                </Button>
              )}
              <Button size="sm" onClick={submit} loading={save.isPending} disabled={!dirty}>
                <Check aria-hidden />
                {tc("saveChanges")}
              </Button>
            </div>
          </div>
        </div>
      </div>
      {confirmDialog}
    </>
  );
}
