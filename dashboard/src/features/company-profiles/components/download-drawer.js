"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { AlertCircle, Mail, Phone, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Drawer, DrawerSection } from "@/components/ui/drawer";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { whatsappNumber } from "@/features/inquiries/reply-templates";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { documentsService } from "@/services/documents.service";

/** One download: who it was (contact, their account), which document and when, and their other downloads. */
export function DownloadDrawer({ id, onClose }) {
  const t = useTranslations("companyProfiles");
  const tc = useTranslations("common");
  const format = useFormatter();
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { data: d, isPending, isError, error, refetch } = useQuery({
    queryKey: ["documents", "download", id, locale],
    queryFn: () => documentsService.download(id),
    enabled: Boolean(id),
  });
  const when = (iso) => format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });

  return (
    <Drawer
      open={Boolean(id)}
      onClose={onClose}
      title={d ? <bdi>{d.name}</bdi> : t("reqs")}
      meta={
        d && (
          <>
            <Badge>{d.document.short}</Badge>
            <span className="text-[0.84rem] text-muted">{when(d.at)}</span>
          </>
        )
      }
      closeLabel={tc("close")}
    >
      {isPending ? (
        <div className="grid h-64 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      ) : isError ? (
        <StateMessage icon={AlertCircle} title={t("downloadsFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
      ) : (
        <>
          <DrawerSection title={t("d.contact")}>
            <div className="grid gap-2.5 rounded-2xl border border-line bg-surface-2 p-4">
              <a href={`mailto:${d.email}`} className="flex min-w-0 items-center gap-2.5 text-ink hover:text-accent" aria-label={`${t("d.email")}: ${d.email}`}>
                <Mail className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="truncate" dir="ltr">
                  {d.email}
                </span>
              </a>
              <a href={`tel:+${whatsappNumber(d.phone)}`} className="flex min-w-0 items-center gap-2.5 text-ink hover:text-accent" aria-label={`${t("d.phone")}: ${d.phone}`}>
                <Phone className="size-4 shrink-0 text-muted" aria-hidden />
                <span dir="ltr">{d.phone}</span>
              </a>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={`https://wa.me/${whatsappNumber(d.phone)}`}
                  target="_blank"
                  rel="noopener"
                  className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "border-[#1faf55] bg-[#1faf55] text-white hover:border-[#178f45] hover:bg-[#178f45] hover:text-white")}
                >
                  {t("d.whatsapp")}
                </a>
                {d.accountId && (
                  <Link href={`/members?open=${d.accountId}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
                    <UserRound aria-hidden />
                    {t("d.openClient")}
                  </Link>
                )}
              </div>
            </div>
          </DrawerSection>

          <DrawerSection title={t("d.document")}>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[0.93rem]">
              {[
                [t("d.document"), d.document.title],
                [t("d.website"), t(d.locale === "ar" ? "webAr" : "webEn")],
                [t("d.date"), when(d.at)],
                d.accountId && [t("d.account"), t("d.yes")],
              ]
                .filter(Boolean)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted">{k}</dt>
                    <dd className="min-w-0 text-ink">{v}</dd>
                  </div>
                ))}
            </dl>
          </DrawerSection>

          {d.others.length > 0 && (
            <DrawerSection title={t("d.others", { n: d.others.length })}>
              <div>
                {d.others.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-3 border-t border-line py-2.5 first:border-t-0">
                    <b className="font-semibold">{o.document.short}</b>
                    <span className="text-[0.85rem] text-muted">{format.dateTime(new Date(o.at), { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                ))}
              </div>
            </DrawerSection>
          )}
        </>
      )}
    </Drawer>
  );
}
