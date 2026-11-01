"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ArrowDown, ArrowUp, Camera, Copy, Eye, EyeOff, Home, LayoutGrid, List, MapPin, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { StatusTabs } from "@/components/ui/status-tabs";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useUrlParams } from "@/hooks/use-url-params";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useCreateListing, useDeleteListing, useDuplicateListing, useListings, useOrderListings, useUpdateListing } from "../hooks/use-properties";
import { PriceLines, SiteBadges, specsOf, useTypesLine } from "./site-card";

/** "Al Wukair Walk Villas" -> "al-wukair-walk-villas" */
const slugOf = (name) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

const FILTERS = {
  all: () => true,
  rent: (l) => l.purposes.includes("rent"),
  sale: (l) => l.purposes.includes("buy"),
  hidden: (l) => !l.isVisible,
};

/**
 * Website -> Properties, as in the prototype: the cards as the website shows them, filtered (all, for
 * rent, for sale, hidden), with show / hide, duplicate, delete and edit; or the "Recommended" order.
 */
export function ListingsView() {
  const t = useTranslations("listings");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const { get, set } = useUrlParams();
  const filter = FILTERS[get("show")] ? get("show") : "all";
  const view = get("view") === "order" ? "order" : "cards";
  const { data, isPending, isError, error, refetch } = useListings();
  const [adding, setAdding] = useState(false);
  const items = data?.items ?? [];
  const shown = items.filter(FILTERS[filter]);

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus aria-hidden />
            {t("add")}
          </Button>
        }
      />
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-line bg-brand-soft/40 px-4 py-3">
        <Tag className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <p className="text-sm">
          <b className="font-semibold text-ink">{t("howTitle")}</b> <span className="text-muted">{t("howText")}</span>
        </p>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        {view === "cards" && (
          <div className="scrollbar-none -mx-1 max-w-full overflow-x-auto px-1">
            <StatusTabs
              label={t("filterBy")}
              value={filter}
              onChange={(value) => set({ show: value === "all" ? null : value })}
              options={Object.keys(FILTERS).map((f) => ({
                value: f,
                label: (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    {t(`filters.${f}`)}
                    <span className="min-w-5 rounded-full bg-surface-2 px-1.5 text-[0.74rem] tabular-nums text-muted">{items.filter(FILTERS[f]).length}</span>
                  </span>
                ),
              }))}
            />
          </div>
        )}
        <div className="flex-1" />
        <StatusTabs
          label={t("viewAs")}
          value={view}
          onChange={(value) => set({ view: value === "cards" ? null : value })}
          options={[
            {
              value: "cards",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <LayoutGrid className="size-4" aria-hidden />
                  {t("views.cards")}
                </span>
              ),
            },
            {
              value: "order",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <List className="size-4" aria-hidden />
                  {t("views.order")}
                </span>
              ),
            },
          ]}
        />
      </div>

      {isPending ? (
        <div className="grid h-48 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      ) : isError ? (
        <Panel>
          <StateMessage icon={AlertCircle} title={t("loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
        </Panel>
      ) : items.length === 0 ? (
        <Panel>
          <StateMessage icon={Home} title={t("empty")} />
        </Panel>
      ) : view === "order" ? (
        <OrderList items={items} />
      ) : shown.length === 0 ? (
        <Panel>
          <StateMessage icon={Home} title={t("emptyFiltered")} />
        </Panel>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(290px,1fr))] gap-5">
          {shown.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      )}
      {adding && <AddListingDialog onClose={() => setAdding(false)} />}
    </>
  );
}

/** A card as the website draws it (in the dashboard's colours), with the admin's row underneath */
function ListingCard({ l }) {
  const typesLine = useTypesLine();
  const t = useTranslations("listings");
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const [confirm, confirmDialog] = useConfirm();
  const update = useUpdateListing();
  const duplicate = useDuplicateListing();
  const remove = useDeleteListing();
  const lang = locale === "ar" ? "ar" : "en";
  const sub = lang === "ar" ? l.subAr || l.subEn : l.subEn;
  const href = `/website/listings/${l.id}`;

  const toggle = () =>
    update.mutate(
      { id: l.id, isVisible: !l.isVisible },
      { onSuccess: () => toast.success(t(l.isVisible ? "hiddenDone" : "shown", { name: l.name })), onError: (e) => toast.error(errorMessage(e)) },
    );
  const copy = () =>
    duplicate.mutate(l.id, {
      onSuccess: (c) => {
        toast.success(t("duplicated"));
        router.push(`/website/listings/${c.id}`);
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  const del = async () => {
    if (!(await confirm({ title: t("deleteTitle", { name: l.name }), description: t("deleteText"), confirmLabel: t("delete") }))) return;
    remove.mutate(l.id, { onSuccess: () => toast.success(t("deleted", { name: l.name })), onError: (e) => toast.error(errorMessage(e)) });
  };
  const icon = "size-9 [&_svg]:size-4";

  return (
    <article className="group grid grid-rows-[auto_1fr_auto] overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow-panel)] transition-[transform,box-shadow] duration-500 ease-soft hover:-translate-y-[3px] hover:shadow-[var(--shadow-float)]">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-[#0b3d5a]" aria-label={t("editLabel", { name: l.name })}>
        {l.photos[0]?.previewThumb && (
          // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
          <img
            src={l.photos[0].previewThumb}
            alt=""
            loading="lazy"
            className={cn("size-full object-cover transition-transform duration-[900ms] ease-soft group-hover:scale-[1.04]", !l.isVisible && "opacity-75 grayscale-[.8]")}
          />
        )}
        <SiteBadges l={l} lang={lang} hiddenLabel={l.isVisible ? null : t("hidden")} />
        <span className="absolute bottom-3 end-3 inline-flex items-center gap-[5px] rounded-lg bg-[rgb(3_26_40/0.72)] px-[9px] py-1 text-[0.78rem] font-semibold text-white">
          <Camera className="size-3.5" aria-hidden />
          {l.photos.length}
        </span>
      </Link>
      <div className="flex flex-col gap-[7px] px-[18px] py-4">
        <PriceLines l={l} lang={lang} tone="app" />
        <h3 className="font-display text-[1.28rem] leading-tight text-ink [html[lang=ar]_&]:text-[1.18rem] [html[lang=ar]_&]:font-semibold">
          {l.name}
          {sub && <small className="mt-0.5 block font-sans text-[0.86rem] font-normal text-muted">{sub}</small>}
        </h3>
        <p className="caps !text-[0.72rem] font-bold text-gold-ink [html[lang=ar]_&]:!text-[0.86rem]">{typesLine(l, lang)}</p>
        <p className="flex items-center gap-1.5 text-[0.93rem] text-ink-2">
          <MapPin className="size-4 shrink-0 text-gold-ink" aria-hidden />
          {l.area}
        </p>
        <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-2.5 text-[0.88rem] text-ink">
          {specsOf(l, lang).map(({ icon: Icon, text }) => (
            <li key={text} className="inline-flex items-center gap-1.5">
              <Icon className="size-4 text-gold-ink" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-2.5 border-t border-line bg-surface-2 px-3.5 pb-3.5 pt-3">
        <p className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 text-[0.84rem] text-muted">
          <Badge tone={l.isVisible ? "success" : "neutral"} dot>
            {t(l.isVisible ? "published" : "hidden")}
          </Badge>
          <span>{t("requests90", { count: l.requests.last90Days ?? 0 })}</span>
        </p>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="icon" className={icon} onClick={toggle} disabled={update.isPending} aria-label={`${t(l.isVisible ? "hide" : "show")}: ${l.name}`} tooltip={t(l.isVisible ? "hide" : "show")}>
            {l.isVisible ? <EyeOff /> : <Eye />}
          </Button>
          <Button variant="ghost" size="icon" className={icon} onClick={copy} disabled={duplicate.isPending} aria-label={t("duplicateLabel", { name: l.name })} tooltip={t("duplicate")}>
            <Copy />
          </Button>
          <Button variant="ghost" size="icon" className={cn(icon, "text-danger hover:bg-danger-soft")} onClick={del} disabled={remove.isPending} aria-label={t("deleteLabel", { name: l.name })} tooltip={t("delete")}>
            <Trash2 />
          </Button>
          <Link href={href} className={cn(buttonVariants({ size: "sm" }), "ms-auto")}>
            <Pencil aria-hidden />
            {t("edit")}
          </Link>
        </div>
      </div>
      {confirmDialog}
    </article>
  );
}

/** "Recommended" on the website: the order, moved one place at a time */
function OrderList({ items }) {
  const t = useTranslations("listings");
  const errorMessage = useErrorMessage();
  const order = useOrderListings();
  const move = (id, step) => {
    const ids = items.map((l) => l.id);
    const i = ids.indexOf(id);
    if (!ids[i + step]) return;
    [ids[i], ids[i + step]] = [ids[i + step], ids[i]];
    order.mutate(ids, { onError: (err) => toast.error(errorMessage(err)) });
  };
  return (
    <Panel>
      <p className="px-5 pb-2 pt-4 text-[0.88rem] text-muted">{t("orderHint")}</p>
      <ol>
        {items.map((l, i) => (
          <li key={l.id} className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] items-center gap-3.5 border-b border-line px-5 py-3 last:border-b-0 max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:gap-2.5">
            <span className="font-display w-6 text-center text-[1.3rem] text-muted">{i + 1}</span>
            {l.photos[0]?.previewThumb ? (
              // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
              <img src={l.photos[0].previewThumb} alt="" className="h-[34px] w-[46px] rounded-[9px] bg-surface-3 object-cover max-sm:hidden" />
            ) : (
              <span className="h-[34px] w-[46px] rounded-[9px] bg-surface-3 max-sm:hidden" />
            )}
            <Link href={`/website/listings/${l.id}`} className="grid min-w-0 leading-snug hover:text-accent">
              <b className="truncate font-semibold">{l.name}</b>
              <small className="truncate text-[0.85rem] text-muted">{l.area}</small>
            </Link>
            <Badge tone={l.isVisible ? "success" : "neutral"} dot className="max-sm:hidden">
              {t(l.isVisible ? "published" : "hidden")}
            </Badge>
            <span className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={() => move(l.id, -1)} disabled={i === 0 || order.isPending} aria-label={t("up", { name: l.name })} tooltip={t("moveUp")}>
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => move(l.id, 1)} disabled={i === items.length - 1 || order.isPending} aria-label={t("down", { name: l.name })} tooltip={t("moveDown")}>
                <ArrowDown />
              </Button>
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function AddListingDialog({ onClose }) {
  const t = useTranslations("listings");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const create = useCreateListing();
  const [v, setV] = useState({ nameEn: "", nameAr: "", slug: "" });
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState(null);
  const submit = (e) => {
    e.preventDefault();
    setError(null);
    if (!v.nameEn.trim() || !v.nameAr.trim()) return setError(t("nameRequired"));
    if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(v.slug)) return setError(t("slugInvalid"));
    create.mutate(v, {
      onSuccess: (listing) => {
        toast.success(t("added"));
        router.push(`/website/listings/${listing.id}`);
      },
      onError: (err) => setError(errorMessage(err)),
    });
  };
  return (
    <Dialog open onClose={onClose} title={t("addTitle")} description={t("addText")} closeLabel={tc("close")}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label={t("fields.nameEn")} htmlFor="nl-name-en">
          <Input
            id="nl-name-en"
            dir="ltr"
            maxLength={120}
            value={v.nameEn}
            onChange={(e) => setV((s) => ({ ...s, nameEn: e.target.value, slug: slugTouched ? s.slug : slugOf(e.target.value) }))}
          />
        </Field>
        <Field label={t("fields.nameAr")} htmlFor="nl-name-ar">
          <Input id="nl-name-ar" dir="rtl" lang="ar" maxLength={120} value={v.nameAr} onChange={(e) => setV((s) => ({ ...s, nameAr: e.target.value }))} />
        </Field>
        <Field label={t("fields.slug")} htmlFor="nl-slug" hint={t("fields.slugHint", { slug: v.slug || "…" })}>
          <Input
            id="nl-slug"
            dir="ltr"
            maxLength={60}
            value={v.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setV((s) => ({ ...s, slug: e.target.value.toLowerCase() }));
            }}
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {tc("cancel")}
          </Button>
          <Button type="submit" loading={create.isPending}>
            {t("add")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
