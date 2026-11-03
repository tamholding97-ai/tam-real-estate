"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ArrowDown, ArrowUp, Info, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog } from "@/components/ui/dialog";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { Switch } from "@/components/ui/switch";
import { useErrorMessage } from "@/hooks/use-error-message";
import { cn } from "@/lib/cn";
import { siteContentService } from "@/services/site-content.service";
import { useChoiceLabel, useLists } from "@/features/lists/hooks/use-lists";
import { useItemChange, useItems, useSaveSection, useSection } from "../hooks/use-site-content";
import { RecordStamp } from "@/components/ui/record-stamp";
import { FieldList, setAt, validate } from "./fields";

/**
 * A list-style website section (Group Companies, Fields of Work, Partners in Success, Photos and Videos):
 * its heading text, then the items as cards (show / hide, edit, order, delete) and an add / edit dialog.
 * `def`: { section, head, title, sub, note, add, empty, fields, headFields, blank, nameOf, card, grid, tools, filter, actions }
 */
export function ListSection({ def }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const head = useSection(def.head);
  const items = useItems(def.section);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState({});
  // Uploaded pictures belong to the section's heading record (an item may not exist yet)
  const ctx = { ownerType: "site", ownerId: head.data?.id };
  const shown = (items.data ?? []).filter((x) => !def.filter || def.filter(x, filters));
  // The drop-down lists: labels for the cards, a new item's first choices, the filters' choices
  const label = useChoiceLabel();
  const lists = useLists();
  const listItems = (key) => lists.data?.[key] ?? [];
  const first = (key) => listItems(key).find((i) => i.isActive)?.code ?? "";

  return (
    <>
      <PageHeader
        title={t(def.title)}
        description={t(def.sub)}
        actions={
          // A section can bring its own add buttons (Photos and Videos: from the Saved Gallery)
          def.actions ? (
            def.actions({ items: items.data ?? [], filters, setEditing, disabled: !head.data || !lists.data, first })
          ) : (
            <Button onClick={() => setEditing({ data: def.blank(first), isVisible: true })} disabled={!head.data || !lists.data}>
              <Plus aria-hidden />
              {t(def.add)}
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-5">
        {def.note && (
          <p className="flex items-start gap-2.5 rounded-[14px] border border-line bg-brand-soft/40 px-4 py-3 text-[0.9rem] text-ink-2">
            <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            {t(def.note)}
          </p>
        )}

        <SectionTextCard head={def.head} fields={def.headFields} />

        {def.tools?.({ items: items.data ?? [], filters, setFilters, t, label, listItems })}

        {items.isPending ? (
          <div className="grid h-48 place-items-center">
            <Spinner label={tc("loading")} />
          </div>
        ) : items.isError ? (
          <Panel>
            <StateMessage icon={AlertCircle} title={errorMessage(items.error)} action={<Button variant="secondary" onClick={() => items.refetch()}>{tc("retry")}</Button>} />
          </Panel>
        ) : shown.length === 0 ? (
          <Panel>
            <StateMessage icon={Info} title={t(def.empty)} description={def.emptyHint && t(def.emptyHint)} />
          </Panel>
        ) : (
          <div className={cn("grid gap-4", def.grid ?? "sm:grid-cols-2 xl:grid-cols-3")}>
            {shown.map((item) => (
              <ItemCard key={item.id} def={def} item={item} all={items.data} label={label} onEdit={() => setEditing(item)} />
            ))}
          </div>
        )}
      </div>

      {editing && <ItemDialog def={def} item={editing} ctx={ctx} onClose={() => setEditing(null)} />}
    </>
  );
}

function ItemCard({ def, item, all, label, onEdit }) {
  const t = useTranslations("siteContent");
  const errorMessage = useErrorMessage();
  const [confirm, confirmDialog] = useConfirm();
  const name = def.nameOf(item.data);
  const index = all.findIndex((x) => x.id === item.id);
  const onError = (e) => toast.error(errorMessage(e));
  const toggle = useItemChange(def.section, (isVisible) => siteContentService.updateItem(def.section, item.id, { isVisible }));
  const order = useItemChange(def.section, (ids) => siteContentService.orderItems(def.section, ids));
  const remove = useItemChange(def.section, () => siteContentService.removeItem(def.section, item.id));
  const move = (step) => {
    const ids = all.map((x) => x.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    order.mutate(ids, { onError });
  };
  const del = async () => {
    if (!(await confirm({ title: t("ld.delQ", { name }), confirmLabel: t("list.deleteLabel", { name }) }))) return;
    remove.mutate(undefined, { onSuccess: () => toast.success(t("ld.deleted", { name })), onError });
  };

  return (
    <article className={cn("flex flex-col overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow-panel)]", !item.isVisible && "[&>div:first-child]:opacity-60")}>
      <div className="flex flex-1 flex-col gap-2 p-[18px]">{def.card(item.data, index, t, label)}</div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-surface-2 px-3.5 py-2.5">
        <span className="inline-flex items-center gap-2 text-[0.85rem] text-ink-2">
          <Switch
            checked={item.isVisible}
            disabled={toggle.isPending}
            label={t("ld.f.show")}
            onChange={(v) => toggle.mutate(v, { onSuccess: () => toast.success(t(v ? "ld.shownT" : "ld.hiddenT", { name })), onError })}
          />
          {t(item.isVisible ? "list.shown" : "list.hidden")}
        </span>
        <span className="ms-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => move(-1)} disabled={index === 0 || order.isPending} aria-label={t("list.moveUp", { name })}>
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => move(1)} disabled={index === all.length - 1 || order.isPending} aria-label={t("list.moveDown", { name })}>
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon" className="text-danger hover:bg-danger-soft" onClick={del} disabled={remove.isPending} aria-label={t("list.deleteLabel", { name })}>
            <Trash2 />
          </Button>
          <Button size="sm" variant="secondary" onClick={onEdit} aria-label={t("list.editLabel", { name })}>
            <Pencil aria-hidden />
            {t("list.edit")}
          </Button>
        </span>
      </div>
      {confirmDialog}
    </article>
  );
}

/** Add (item without id) or edit an item */
function ItemDialog({ def, item, ctx, onClose }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const [draft, setDraft] = useState({ ...item.data, __visible: item.isVisible });
  const [errs, setErrs] = useState({});
  const save = useItemChange(def.section, ({ data, isVisible }) =>
    item.id ? siteContentService.updateItem(def.section, item.id, { data, isVisible }) : siteContentService.createItem(def.section, { data, isVisible }),
  );
  const fields = [...def.fields, { k: "__visible", type: "toggle", label: "ld.f.show" }];
  const submit = (e) => {
    e.preventDefault();
    const found = validate(def.fields, draft, t);
    setErrs(found);
    if (Object.keys(found).length) return;
    const { __visible, ...data } = draft;
    const name = def.nameOf(data);
    save.mutate(
      { data, isVisible: __visible },
      {
        onSuccess: () => {
          toast.success(item.id ? t("list.saved") : t("ld.added", { name }));
          onClose();
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };
  return (
    <Dialog open onClose={onClose} title={item.id ? t("ld.editTitle", { name: def.nameOf(item.data) }) : t(def.add)} closeLabel={tc("close")} wide>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FieldList
          fields={fields}
          data={draft}
          // A new gallery picture brings its small copy (one from the Saved Gallery has one)
          onChange={(path, v, extra) =>
            setDraft((d) => (path === "media.src" ? setAt(setAt(d, path, v), "media.thumb", extra?.thumb && extra.thumb !== v ? extra.thumb : "") : setAt(d, path, v)))
          }
          errs={errs}
          ctx={ctx}
          idPrefix={`it-${def.section}`}
        />
        {item.stamp && <RecordStamp stamp={item.stamp} />}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {tc("cancel")}
          </Button>
          <Button type="submit" loading={save.isPending}>
            {item.id ? tc("saveChanges") : t(def.add)}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/**
 * The heading and intro the website shows above a section (`head`: its section key), with a dialog
 * to edit them. Also on the Company Profiles page.
 */
export function SectionTextCard({ head, fields }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const section = useSection(head);
  const [open, setOpen] = useState(false);
  const L = (o) => (locale === "ar" ? o?.ar || o?.en : o?.en) ?? "";
  const d = section.data?.data;
  return (
    <Panel className="flex flex-wrap items-start justify-between gap-4 p-[22px] max-sm:p-4">
      {section.isPending ? (
        <Spinner label={tc("loading")} />
      ) : section.isError ? (
        <p className="text-danger">{errorMessage(section.error)}</p>
      ) : (
        <>
          <div className="grid min-w-0 gap-1">
            <p className="caps !text-[0.72rem] font-bold text-muted [html[lang=ar]_&]:!text-[0.84rem]">{t("ld.sectionText")}</p>
            {d.eyebrow && <p className="text-[0.8rem] font-semibold uppercase tracking-[0.12em] text-gold-ink [html[lang=ar]_&]:tracking-normal">{L(d.eyebrow)}</p>}
            <p className="font-display text-[1.3rem] text-ink [html[lang=ar]_&]:font-semibold">{L(d.title)}</p>
            {L(d.lead ?? d.hint) && <p className="text-[0.9rem] text-ink-2">{L(d.lead ?? d.hint)}</p>}
          </div>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            <Pencil aria-hidden />
            {t("ld.editText")}
          </Button>
          {open && <HeadDialog head={head} fields={fields} section={section.data} onClose={() => setOpen(false)} />}
        </>
      )}
    </Panel>
  );
}

/** The heading and intro above the section on the website */
function HeadDialog({ head, fields, section, onClose }) {
  const t = useTranslations("siteContent");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const [draft, setDraft] = useState(section.data);
  const [errs, setErrs] = useState({});
  const save = useSaveSection(head);
  const submit = (e) => {
    e.preventDefault();
    const found = validate(fields, draft, t);
    setErrs(found);
    if (Object.keys(found).length) return;
    save.mutate(draft, {
      onSuccess: () => {
        toast.success(t("list.textSaved"));
        onClose();
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };
  return (
    <Dialog open onClose={onClose} title={t("ld.editText")} description={t("ld.textHint")} closeLabel={tc("close")} wide>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <FieldList fields={fields} data={draft} onChange={(path, v) => setDraft((d) => setAt(d, path, v))} errs={errs} idPrefix={`hd-${head}`} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {tc("cancel")}
          </Button>
          <Button type="submit" loading={save.isPending}>
            {tc("saveChanges")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
