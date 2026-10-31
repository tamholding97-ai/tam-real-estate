"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  EyeOff,
  Home,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Tag,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link, useRouter } from "@/i18n/navigation";
import { useCreateListing, useListings, useOrderListings } from "../hooks/use-properties";

/** "Al Wukair Walk Villas" -> "al-wukair-walk-villas" */
const slugOf = (name) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** Website -> Properties: the cards on tam.com.qa in "Recommended" order; each opens its page editor. */
export function ListingsView() {
  const t = useTranslations("listings");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const { data, isPending, isError, error, refetch } = useListings();
  const order = useOrderListings();
  const [adding, setAdding] = useState(false);
  const items = data?.items ?? [];
  const move = (id, step) => {
    const ids = items.map((l) => l.id);
    const i = ids.indexOf(id);
    if (!ids[i + step]) return;
    [ids[i], ids[i + step]] = [ids[i + step], ids[i]];
    order.mutate(ids, { onError: (err) => toast.error(errorMessage(err)) });
  };

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden />
            {t("add")}
          </Button>
        }
      />
      <div className="border-line bg-brand-soft/40 mb-5 flex items-start gap-3 rounded-xl border px-4 py-3">
        <Tag className="text-brand mt-0.5 size-4 shrink-0" aria-hidden />
        <p className="text-sm">
          <b className="text-ink font-semibold">{t("howTitle")}</b>{" "}
          <span className="text-muted">{t("howText")}</span>
        </p>
      </div>
      {isPending ? (
        <div className="grid h-48 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      ) : isError ? (
        <Panel>
          <StateMessage
            icon={AlertCircle}
            title={t("loadFailed")}
            description={errorMessage(error)}
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                {tc("retry")}
              </Button>
            }
          />
        </Panel>
      ) : items.length === 0 ? (
        <Panel>
          <StateMessage icon={Home} title={t("empty")} />
        </Panel>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {items.map((l, i) => (
            <ListingCard
              key={l.id}
              l={l}
              first={i === 0}
              last={i === items.length - 1}
              onMove={move}
              moving={order.isPending}
            />
          ))}
        </div>
      )}
      {adding && <AddListingDialog onClose={() => setAdding(false)} />}
    </>
  );
}

function ListingCard({ l, first, last, onMove, moving }) {
  const t = useTranslations("listings");
  const format = useFormatter();
  const photo = l.photos[0]?.previewThumb;
  const price = (pu) => {
    const v = pu === "rent" ? l.rentFrom : l.buyFrom;
    if (!v) return t("onRequest");
    return t(pu === "rent" ? "rentPrice" : "buyPrice", { price: format.number(v) });
  };
  return (
    <Panel className={`flex flex-col overflow-hidden ${l.isVisible ? "" : "opacity-75"}`}>
      <Link href={`/website/listings/${l.id}`} className="bg-paper relative block aspect-[16/7]">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
          <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />
        )}
        <span className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          {l.purposes.map((pu) => (
            <Badge key={pu} className="bg-white/90 !text-[#06304a]">
              {t(`purposes.${pu}`)}
            </Badge>
          ))}
          {l.isExclusive && (
            <Badge tone="brand" className="bg-white/90 !text-[#094a6a]">
              {t("exclusive")}
            </Badge>
          )}
        </span>
        {!l.isVisible && (
          <span className="absolute end-3 top-3">
            <Badge className="bg-black/70 text-white">
              <EyeOff className="size-3" aria-hidden />
              {t("hidden")}
            </Badge>
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <Link
            href={`/website/listings/${l.id}`}
            className="text-ink hover:text-brand text-[15px] font-semibold"
          >
            {l.name}
          </Link>
          <p className="text-muted mt-0.5 flex items-center gap-1 text-[13px]">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            {[l.area, l.types.map((x) => t(`types.${x}`)).join(", ")].filter(Boolean).join(" · ")}
          </p>
        </div>
        <ul className="flex flex-col gap-1 text-sm">
          {l.purposes.map((pu) => (
            <li key={pu} className="flex justify-between gap-3">
              <span className="text-muted">{t(`purposes.${pu}From`)}</span>
              <span className="text-ink font-medium tabular-nums">{price(pu)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Badge>
            <CalendarDays className="size-3" aria-hidden />
            {t("viewings", { n: l.requests.viewings })}
          </Badge>
          <Badge>
            <MessageSquare className="size-3" aria-hidden />
            {t("enquiries", { n: l.requests.enquiries })}
          </Badge>
          <span className="ms-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onMove(l.id, -1)}
              disabled={first || moving}
              aria-label={t("up", { name: l.name })}
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onMove(l.id, 1)}
              disabled={last || moving}
              aria-label={t("down", { name: l.name })}
            >
              <ArrowDown className="size-4" />
            </Button>
            <Link
              href={`/website/listings/${l.id}`}
              className="text-brand hover:bg-brand-soft inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium"
            >
              <Pencil className="size-4" aria-hidden />
              {t("edit")}
            </Link>
          </span>
        </div>
      </div>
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
    <Dialog
      open
      onClose={onClose}
      title={t("addTitle")}
      description={t("addText")}
      closeLabel={tc("close")}
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label={t("fields.nameEn")} htmlFor="nl-name-en">
          <Input
            id="nl-name-en"
            dir="ltr"
            maxLength={120}
            value={v.nameEn}
            onChange={(e) =>
              setV((s) => ({
                ...s,
                nameEn: e.target.value,
                slug: slugTouched ? s.slug : slugOf(e.target.value),
              }))
            }
          />
        </Field>
        <Field label={t("fields.nameAr")} htmlFor="nl-name-ar">
          <Input
            id="nl-name-ar"
            dir="rtl"
            lang="ar"
            maxLength={120}
            value={v.nameAr}
            onChange={(e) => setV((s) => ({ ...s, nameAr: e.target.value }))}
          />
        </Field>
        <Field
          label={t("fields.slug")}
          htmlFor="nl-slug"
          hint={t("fields.slugHint", { slug: v.slug || "…" })}
        >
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
          <p role="alert" className="text-danger text-sm">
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
