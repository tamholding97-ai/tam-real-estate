"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, Newspaper, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useArticles, useDeleteArticle } from "../hooks/use-articles";
import { useChoiceLabel } from "@/features/lists/hooks/use-lists";

/** The blog, as in the prototype: each article with its cover, category, read time and state; edit or delete. */
export function ArticlesView() {
  const t = useTranslations("blog");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const { data, isPending, isError, error, refetch } = useArticles();

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Link href="/articles/new" className={buttonVariants()}>
            <Plus aria-hidden />
            {t("add")}
          </Link>
        }
      />
      <Panel>
        {isPending ? (
          <div className="grid h-48 place-items-center">
            <Spinner label={tc("loading")} />
          </div>
        ) : isError ? (
          <StateMessage icon={AlertCircle} title={t("loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
        ) : data.length === 0 ? (
          <StateMessage icon={Newspaper} title={t("empty")} />
        ) : (
          <ul className="divide-y divide-line">
            {data.map((a) => (
              <ArticleRow key={a.id} a={a} />
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function ArticleRow({ a }) {
  const label = useChoiceLabel();
  const t = useTranslations("blog");
  const tc = useTranslations("common");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const errorMessage = useErrorMessage();
  const [confirm, confirmDialog] = useConfirm();
  const remove = useDeleteArticle();
  const del = async () => {
    if (!(await confirm({ title: t("deleteTitle", { name: a.title }), description: t("deleteText"), confirmLabel: tc("delete") }))) return;
    remove.mutate(a.id, { onSuccess: () => toast.success(t("deleted")), onError: (e) => toast.error(errorMessage(e)) });
  };
  const href = `/articles/${a.id}`;
  return (
    <li className="grid grid-cols-[132px_minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 max-sm:grid-cols-[88px_minmax(0,1fr)] max-sm:gap-3 max-sm:px-4">
      <Link href={href} className="block overflow-hidden rounded-xl bg-surface-3" aria-label={t("editLabel", { name: a.title })}>
        {a.coverPreview && (
          // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
          <img src={a.coverPreview} alt="" className={cn("aspect-[16/10] w-full object-cover", !a.isVisible && "opacity-60 grayscale-[.7]")} />
        )}
      </Link>
      <div className="grid min-w-0 gap-1">
        <small className="caps !text-[0.7rem] font-bold text-gold-ink [html[lang=ar]_&]:!text-[0.84rem]">{label("cat", a.category)}</small>
        <Link href={href} className="font-semibold leading-snug text-ink hover:text-accent">
          {a.title}
        </Link>
        <span className="text-[0.85rem] text-muted">
          {t("readMin", { n: a.readMinutes })} · {t("updated", { when: format.relativeTime(new Date(a.updatedAt), now) })}
        </span>
        <span className="mt-1 flex flex-wrap gap-1.5">
          <Badge tone={a.isVisible ? "success" : "neutral"} dot>
            {t(a.isVisible ? "published" : "hidden")}
          </Badge>
          {a.isFeatured && (
            <Badge tone="violet">
              <Star className="size-3" aria-hidden />
              {t("featured")}
            </Badge>
          )}
        </span>
      </div>
      <div className="flex items-center gap-1.5 max-sm:col-span-2 max-sm:justify-end">
        <Button variant="ghost" size="icon" className="text-danger hover:bg-danger-soft" onClick={del} disabled={remove.isPending} aria-label={t("deleteLabel", { name: a.title })}>
          <Trash2 />
        </Button>
        <Link href={href} className={buttonVariants({ size: "sm" })}>
          <Pencil aria-hidden />
          {t("edit")}
        </Link>
      </div>
      {confirmDialog}
    </li>
  );
}
