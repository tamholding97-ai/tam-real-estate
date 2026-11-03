"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Ban, KeyRound, Lock, Mail, Pencil, Phone, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Drawer, DrawerSection } from "@/components/ui/drawer";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useAuth } from "@/features/auth/auth-provider";
import { StagePill } from "@/features/inquiries/components/inquiry-parts";
import { whatsappNumber } from "@/features/inquiries/reply-templates";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { membersService } from "@/services/members.service";
import { useChangeMemberStatus, useDeleteMember, useMemberSection, useUnlockMember } from "../hooks/use-members";
import { ClientStatePill, clientState } from "./client-parts";
import { MemberDialog } from "./member-dialog";
import { RecordStamp } from "@/components/ui/record-stamp";
import { SetPasswordDialog } from "./website-account-dialogs";

const moreLink = "group inline-flex items-center gap-[7px] py-1 text-[0.84rem] font-semibold text-accent";
const arrow = "size-[15px] transition-transform group-hover:translate-x-[3px] rtl:-scale-x-100 rtl:group-hover:-translate-x-[3px]";

/** The client drawer: contact, account, their requests; edit, new password, unlock, disable / enable, delete. */
export function ClientDrawer({ id, onClose }) {
  const t = useTranslations("clients");
  const tc = useTranslations("common");
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 30_000 });
  const errorMessage = useErrorMessage();
  const { can } = useAuth();
  const canManage = can("members.manage");
  const { data: m, isPending, isError, error, refetch } = useQuery({
    queryKey: ["members", "one", id, locale],
    queryFn: () => membersService.get(id),
    enabled: Boolean(id),
  });
  const [dialog, setDialog] = useState(null);
  const [confirm, confirmDialog] = useConfirm();
  const unlock = useUnlockMember();
  const status = useChangeMemberStatus();
  const remove = useDeleteMember();
  const state = m && clientState(m);

  const toggle = async () => {
    const disabling = state !== "disabled";
    if (disabling && !(await confirm({ title: t("d.disableTitle", { name: m.name }), description: t("d.disableBody"), confirmLabel: t("d.disable") }))) return;
    status.mutate(
      { id: m.id, status: disabling ? "deactivated" : "active" },
      { onSuccess: () => toast.success(t(disabling ? "d.disabled" : "d.enabled", { name: m.name })), onError: (e) => toast.error(errorMessage(e)) },
    );
  };
  const doUnlock = () =>
    unlock.mutate(m.id, { onSuccess: () => toast.success(t("d.enabled", { name: m.name })), onError: (e) => toast.error(errorMessage(e)) });
  const askDelete = async () => {
    if (!(await confirm({ title: t("d.deleteTitle", { name: m.name }), description: t("d.deleteBody"), confirmLabel: t("d.delete") }))) return;
    remove.mutate(m.id, {
      onSuccess: () => {
        toast.success(t("d.deleted"));
        onClose();
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  };

  const meta = m && (
    <>
      <ClientStatePill member={m} />
      <Badge>{t(m.locale === "ar" ? "webAr" : "webEn")}</Badge>
      <span className="text-[0.84rem] text-muted">
        {t("d.joined")} {format.dateTime(new Date(m.createdAt), { day: "numeric", month: "short", year: "numeric" })}
      </span>
    </>
  );
  const footer = m && canManage && state !== "deleted" && (
    <>
      <Button size="sm" variant="secondary" onClick={() => setDialog("edit")}>
        <Pencil aria-hidden />
        {t("d.edit")}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => setDialog("password")}>
        <KeyRound aria-hidden />
        {t("d.password")}
      </Button>
      {state === "disabled" ? (
        <Button size="sm" loading={status.isPending} onClick={toggle}>
          {t("d.enable")}
        </Button>
      ) : (
        <Button size="sm" variant="secondary" loading={status.isPending} onClick={toggle}>
          <Ban aria-hidden />
          {t("d.disable")}
        </Button>
      )}
    </>
  );

  return (
    <Drawer open={Boolean(id)} onClose={onClose} title={m ? <bdi>{m.name}</bdi> : t("title")} meta={meta} footer={footer} closeLabel={tc("close")}>
      {isPending ? (
        <div className="grid h-64 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      ) : isError ? (
        <StateMessage icon={AlertCircle} title={t("d.loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
      ) : (
        <>
          {state === "locked" && (
            <Warning icon={Lock}>
              {t("d.lockedMsg", { when: format.relativeTime(new Date(m.lockedUntil), now) })}{" "}
              {canManage && (
                <button type="button" onClick={doUnlock} disabled={unlock.isPending} className="font-semibold underline underline-offset-2">
                  {t("d.unlock")}
                </button>
              )}
            </Warning>
          )}
          {state === "disabled" && <Warning icon={Ban}>{t("d.disabledMsg")}</Warning>}
          {state === "deleted" && <Warning icon={Trash2}>{t("d.deletedMsg")}</Warning>}

          <DrawerSection title={t("d.contact")}>
            <div className="grid gap-2.5 rounded-2xl border border-line bg-surface-2 p-4">
              {m.email && (
                <a href={`mailto:${m.email}`} className="flex min-w-0 items-center gap-2.5 text-ink hover:text-accent" aria-label={`${t("d.email")}: ${m.email}`}>
                  <Mail className="size-4 shrink-0 text-muted" aria-hidden />
                  <span className="truncate" dir="ltr">
                    {m.email}
                  </span>
                </a>
              )}
              {m.phone && (
                <a href={`tel:+${whatsappNumber(m.phone)}`} className="flex min-w-0 items-center gap-2.5 text-ink hover:text-accent" aria-label={`${t("d.phone")}: ${m.phone}`}>
                  <Phone className="size-4 shrink-0 text-muted" aria-hidden />
                  <span dir="ltr">{m.phone}</span>
                </a>
              )}
              {m.phone && (
                <div>
                  <a
                    href={`https://wa.me/${whatsappNumber(m.phone)}`}
                    target="_blank"
                    rel="noopener"
                    className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "border-[#1faf55] bg-[#1faf55] text-white hover:border-[#178f45] hover:bg-[#178f45] hover:text-white")}
                  >
                    {t("d.whatsapp")}
                  </a>
                </div>
              )}
            </div>
          </DrawerSection>

          <DrawerSection title={t("d.account")}>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[0.93rem]">
              {[
                [t("d.joined"), format.dateTime(new Date(m.createdAt), { dateStyle: "medium", timeStyle: "short" })],
                [t("d.seen"), m.lastLoginAt ? format.dateTime(new Date(m.lastLoginAt), { dateStyle: "medium", timeStyle: "short" }) : t("d.never")],
                [t("d.lang"), t(m.locale === "ar" ? "d.langAr" : "d.langEn")],
                [t("d.consent"), m.contactConsentAt ? `${t("d.yes")} · ${format.dateTime(new Date(m.contactConsentAt), { dateStyle: "medium" })}` : t("d.no")],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0 text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <RecordStamp stamp={m.stamp} created={false} className="mt-3" />
          </DrawerSection>

          <ClientRequests id={m.id} count={m.requests} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href={`/members/${m.id}`} className={moreLink}>
              {t("d.fullProfile")}
              <ArrowRight className={arrow} aria-hidden />
            </Link>
            {can("members.delete") && state !== "deleted" && (
              <Button size="sm" variant="ghost" onClick={askDelete} loading={remove.isPending} className="text-danger hover:bg-danger-soft">
                <Trash2 aria-hidden />
                {t("d.delete")}
              </Button>
            )}
          </div>

          {/* Inside the drawer, so they open on top of it */}
          <MemberDialog member={dialog === "edit" ? m : null} onClose={() => setDialog(null)} />
          <SetPasswordDialog member={dialog === "password" ? m : null} onClose={() => setDialog(null)} />
        </>
      )}
      {confirmDialog}
    </Drawer>
  );
}

function Warning({ icon: Icon, children }) {
  return (
    <p className="flex items-start gap-2.5 rounded-[14px] border border-warning/30 bg-warning-soft px-3.5 py-3 text-[0.9rem] text-warning">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Their viewing requests and enquiries, newest first; each opens in Inquiries */
function ClientRequests({ id, count }) {
  const t = useTranslations("clients.d");
  const ti = useTranslations("inquiries");
  const format = useFormatter();
  const { data } = useMemberSection(id, "requests", 1, 50);
  const items = data?.items ?? [];
  return (
    <DrawerSection
      title={
        <>
          {t("requests")} <span className="text-muted/80">({count ?? 0})</span>
        </>
      }
    >
      {items.length ? (
        <div>
          {items.map((q) => (
            <Link
              key={q.id}
              href={`/inquiries?open=${q.id}`}
              className="-mx-2.5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-line px-2.5 py-3 text-ink transition-colors first:border-t-0 hover:bg-surface-2"
            >
              <span className="grid min-w-0 leading-snug">
                <b className="truncate font-semibold">{q.property}</b>
                <small className="truncate text-[0.85rem] text-muted">
                  {ti(`kind.${q.kind}`)} ·{" "}
                  <span className="font-mono" dir="ltr">
                    {q.ref}
                  </span>
                </small>
              </span>
              <span className="grid justify-items-end gap-1 text-[0.85rem] text-muted">
                <StagePill stage={q.stage} />
                <span>{format.dateTime(new Date(q.at), { day: "numeric", month: "short", year: "numeric" })}</span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-[0.88rem] text-muted">{t("noReq")}</p>
      )}
    </DrawerSection>
  );
}
