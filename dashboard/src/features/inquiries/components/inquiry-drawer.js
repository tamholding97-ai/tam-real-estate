"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertCircle, AlertTriangle, ArrowRight, CalendarDays, Check, Copy, Mail, Phone, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { controlClass } from "@/components/ui/control-class";
import { Drawer, DrawerSection } from "@/components/ui/drawer";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useAuth } from "@/features/auth/auth-provider";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import {
  useAddInquiryNote,
  useAssignInquiry,
  useCloseInquiry,
  useDeleteInquiry,
  useInquiry,
  useInquiryOptions,
  useMarkContacted,
  useReopenInquiry,
  useScheduleViewing,
} from "../hooks/use-inquiries";
import { replyFor, whatsappNumber } from "../reply-templates";
import { useChoiceLabel, useChoices, useLists } from "@/features/lists/hooks/use-lists";
import { RecordStamp } from "@/components/ui/record-stamp";
import { CLOSED_WEEKDAYS, DAY, KindPill, StagePill, firstName, isoDay, toDate, useDates } from "./inquiry-parts";

const textarea = cn(controlClass, "h-auto min-h-[72px] py-2 leading-relaxed");
const moreLink = "group inline-flex items-center gap-[7px] py-1 text-[0.84rem] font-semibold text-accent";
const box = "rounded-2xl border border-line bg-surface-2 p-4";

/** The inquiry drawer: who sent it and for which property, a reply ready to send, assignment, notes, history and the next step. */
export function InquiryDrawer({ id, onClose }) {
  const label = useChoiceLabel();
  const t = useTranslations("inquiries");
  const tc = useTranslations("common");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const errorMessage = useErrorMessage();
  const { can } = useAuth();
  const canManage = can("inquiries.manage");
  const { data: q, isPending, isError, error, refetch } = useInquiry(id);
  // The form shown at the top: "schedule", "close" or none
  const [form, setForm] = useState(null);
  const [confirm, confirmDialog] = useConfirm();
  const contacted = useMarkContacted();
  const reopen = useReopenInquiry();
  const remove = useDeleteInquiry();

  const close = () => {
    setForm(null);
    onClose();
  };
  const run = (mutation, value, done) => mutation.mutate(value, { onSuccess: () => done && toast.success(done), onError: (e) => toast.error(errorMessage(e)) });

  const meta = q && (
    <>
      <span className="font-mono text-[0.8rem] text-muted" dir="ltr">
        {q.ref}
      </span>
      <KindPill kind={q.kind} />
      <StagePill stage={q.stage} />
      {q.stage === "closed" && q.outcome && <Badge>{label("outcome", q.outcome)}</Badge>}
      <span className="text-[0.84rem] text-muted">{format.relativeTime(new Date(q.createdAt), now)}</span>
    </>
  );

  const footer = q && canManage && (
    <>
      {q.stage === "new" && (
        <Button size="sm" loading={contacted.isPending} onClick={() => run(contacted, q.id, t("toast.contacted", { ref: q.ref }))}>
          <Check aria-hidden />
          {t("d.markContacted")}
        </Button>
      )}
      {q.stage !== "closed" ? (
        <>
          <Button size="sm" variant="secondary" onClick={() => setForm(form === "schedule" ? null : "schedule")} aria-expanded={form === "schedule"}>
            <CalendarDays aria-hidden />
            {t(q.stage === "scheduled" ? "d.reschedule" : "d.schedule")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setForm(form === "close" ? null : "close")} aria-expanded={form === "close"}>
            {t("d.closeReq")}
          </Button>
        </>
      ) : (
        <Button size="sm" variant="secondary" loading={reopen.isPending} onClick={() => run(reopen, q.id, t("toast.reopened", { ref: q.ref }))}>
          <RotateCcw aria-hidden />
          {t("d.reopen")}
        </Button>
      )}
    </>
  );

  const askDelete = async () => {
    if (!(await confirm({ title: t("del.title", { ref: q.ref }), description: t("del.description"), confirmLabel: t("del.action") }))) return;
    remove.mutate(q.id, {
      onSuccess: () => {
        toast.success(t("del.done", { ref: q.ref }));
        close();
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  };

  return (
    <Drawer open={Boolean(id)} onClose={close} title={q ? <bdi>{q.client.name}</bdi> : t("title")} meta={meta} footer={footer} closeLabel={tc("close")}>
      {isPending ? (
        <div className="grid h-64 place-items-center">
          <Spinner label={tc("loading")} />
        </div>
      ) : isError ? (
        <StateMessage icon={AlertCircle} title={t("d.loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
      ) : (
        <>
          {form === "schedule" && <ScheduleForm key={`s-${q.id}`} q={q} onDone={() => setForm(null)} />}
          {form === "close" && <CloseForm key={`c-${q.id}`} q={q} onDone={() => setForm(null)} />}
          <ClientSection q={q} />
          <PropertySection q={q} />
          <RequestSection q={q} />
          {q.stage !== "closed" && q.client.phone && <ReplySection q={q} />}
          <AssignSection q={q} canManage={canManage} />
          <NotesSection q={q} canManage={canManage} />
          <HistorySection q={q} />
          {can("inquiries.delete") && (
            <div>
              <Button size="sm" variant="ghost" onClick={askDelete} loading={remove.isPending} className="text-danger hover:bg-danger-soft">
                <Trash2 aria-hidden />
                {t("del.action")}
              </Button>
            </div>
          )}
        </>
      )}
      {confirmDialog}
    </Drawer>
  );
}

// ---------------------------------------------------------------- sections

function ContactRow({ icon: Icon, href, label, children }) {
  return (
    <a href={href} className="flex min-w-0 items-center gap-2.5 text-[0.93rem] text-ink hover:text-accent" aria-label={`${label}: ${children}`}>
      <Icon className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="truncate" dir="ltr">
        {children}
      </span>
    </a>
  );
}

function ClientSection({ q }) {
  const t = useTranslations("inquiries.d");
  const c = q.client;
  return (
    <DrawerSection title={t("client")}>
      <div className={cn(box, "grid gap-2.5")}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={c.name} />
          <span className="grid min-w-0 leading-tight">
            <b className="truncate font-semibold">
              <bdi>{c.name}</bdi>
            </b>
            <small className="text-[0.85rem] text-muted">{c.deleted ? t("accountGone") : t(q.locale === "ar" ? "webAr" : "webEn")}</small>
          </span>
        </div>
        {c.email && (
          <ContactRow icon={Mail} href={`mailto:${c.email}`} label={t("email")}>
            {c.email}
          </ContactRow>
        )}
        {c.phone && (
          <ContactRow icon={Phone} href={`tel:+${whatsappNumber(c.phone)}`} label={t("phone")}>
            {c.phone}
          </ContactRow>
        )}
        {!c.deleted && (
          <div>
            <Link href={`/members?open=${c.id}`} className={moreLink}>
              {t("openClient")}
              <ArrowRight className="size-[15px] transition-transform group-hover:translate-x-[3px] rtl:-scale-x-100 rtl:group-hover:-translate-x-[3px]" aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </DrawerSection>
  );
}

function PropertySection({ q }) {
  const t = useTranslations("inquiries.d");
  const format = useFormatter();
  const { can } = useAuth();
  const l = q.listing;
  const prices = l
    ? [
        l.purposes.includes("rent") && l.rentFrom && t("rentFrom", { n: format.number(l.rentFrom) }),
        l.purposes.includes("buy") && l.buyFrom && t("buyFrom", { n: format.number(l.buyFrom, { notation: "compact" }) }),
      ].filter(Boolean)
    : [];
  return (
    <DrawerSection title={t("property")}>
      <div className="flex min-w-0 items-center gap-3.5">
        {q.thumb && (
          // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
          <img src={q.thumb} alt="" className="h-[52px] w-[72px] shrink-0 rounded-xl bg-surface-3 object-cover" />
        )}
        <span className="grid min-w-0 leading-snug">
          <b className="font-semibold">{q.property}</b>
          <small className="text-[0.86rem] text-muted">{l ? [l.area, prices.join(" · ") || t("onRequest")].filter(Boolean).join(" · ") : t("listingGone")}</small>
          {l && can("website.content") && (
            <Link href={`/website/listings/${q.listingId}`} className={moreLink}>
              {t("openListing")}
              <ArrowRight className="size-[15px] transition-transform group-hover:translate-x-[3px] rtl:-scale-x-100 rtl:group-hover:-translate-x-[3px]" aria-hidden />
            </Link>
          )}
        </span>
      </div>
    </DrawerSection>
  );
}

function RequestSection({ q }) {
  const label = useChoiceLabel();
  const t = useTranslations("inquiries");
  const d = useDates();
  const sentFrom = t("d.sentFrom", { lang: t(q.locale === "ar" ? "d.webAr" : "d.webEn"), date: d.dateTime(q.createdAt) });
  const rows = [
    q.kind === "viewing" && [t("d.prefDate"), q.preferredDate ? d.day(q.preferredDate, { weekday: "long", day: "numeric", month: "long" }) : "—"],
    q.kind === "viewing" && [t("d.prefTime"), q.timeSlot ? label("slot", q.timeSlot) : "—"],
    q.schedule && [
      t("d.booked"),
      <>
        <b className="font-semibold text-violet">{d.booked(q.schedule)}</b>
        {q.schedule.with && <span className="text-muted"> {t("d.with", { who: q.schedule.with.name })}</span>}
      </>,
    ],
  ].filter(Boolean);
  return (
    <DrawerSection title={t("d.request")}>
      {rows.length > 0 && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[0.93rem]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <RecordStamp stamp={q.stamp} created={false} />
      {q.message ? (
        <div className="rounded-[14px] border border-line border-s-[3px] border-s-gold bg-surface-2 px-4 py-3.5 leading-relaxed whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">
          <span dir="auto">{q.message}</span>
          <small className="mt-2 block text-[0.8rem] text-muted">{sentFrom}</small>
        </div>
      ) : (
        <p className="text-[0.88rem] text-muted">
          {t("d.noMsg")} {sentFrom}
        </p>
      )}
    </DrawerSection>
  );
}

function ReplySection({ q }) {
  const t = useTranslations("inquiries.d");
  const { user } = useAuth();
  const { data: lists } = useLists();
  // A viewing time's label in the client's language, without its hours ("Morning (9am–12pm)" -> "Morning")
  const slotLabel = (lang, code) => {
    const item = lists?.slot?.find((i) => i.code === code);
    return item ? (lang === "ar" ? item.ar || item.en : item.en).replace(/\s*[(（][^)）]*[)）]\s*$/, "") : code;
  };
  const reply = replyFor(q, user ?? {}, slotLabel);
  const wa = `https://wa.me/${whatsappNumber(q.client.phone)}?text=${encodeURIComponent(reply.text)}`;
  const mail = `mailto:${encodeURIComponent(q.client.email ?? "")}?subject=${encodeURIComponent(reply.subject)}&body=${encodeURIComponent(reply.text)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reply.text);
      toast.success(t("copied"));
    } catch {
      // Clipboard blocked: the text is on screen to select
    }
  };
  return (
    <DrawerSection
      title={t.rich("reply", { name: firstName(q.client.name), n: (chunks) => <bdi className="normal-case tracking-[0.02em]">{chunks}</bdi> })}
      hint={t("replyNote", { lang: t(reply.lang === "ar" ? "langAr" : "langEn") })}
    >
      <div
        dir={reply.lang === "ar" ? "rtl" : "ltr"}
        lang={reply.lang}
        className={cn("rounded-[14px] border border-line border-s-[3px] border-s-gold bg-surface-2 px-4 py-3.5 leading-relaxed whitespace-pre-wrap text-ink", reply.lang === "ar" && "font-[family-name:var(--font-arabic)]")}
      >
        {reply.text}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <a href={wa} target="_blank" rel="noopener" className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "border-[#1faf55] bg-[#1faf55] text-white hover:border-[#178f45] hover:bg-[#178f45] hover:text-white")}>
          <svg viewBox="0 0 24 24" aria-hidden className="fill-current">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1 0-1.4.8-2.2 1-2.5.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 .9c.3.2.5.2.6.4.1.1.1.7-.1 1.4Z" />
          </svg>
          {t("whatsapp")}
        </a>
        {q.client.email && (
          <a href={mail} className={buttonVariants({ size: "sm", variant: "secondary" })}>
            <Mail aria-hidden />
            {t("email")}
          </a>
        )}
        <Button size="sm" variant="ghost" onClick={copy}>
          <Copy aria-hidden />
          {t("copy")}
        </Button>
      </div>
    </DrawerSection>
  );
}

function AssignSection({ q, canManage }) {
  const t = useTranslations("inquiries.d");
  const errorMessage = useErrorMessage();
  const { user } = useAuth();
  const options = useInquiryOptions();
  const assign = useAssignInquiry();
  const team = options.data?.team ?? [];
  // Someone no longer active stays in the list while the request is theirs
  const people = q.assignee && !team.some((u) => u.id === q.assignee.id) ? [...team, q.assignee] : team;
  return (
    <DrawerSection title={<label htmlFor="iq-assign">{t("assign")}</label>}>
      {canManage ? (
        <Select
          id="iq-assign"
          value={q.assignee?.id ?? ""}
          disabled={assign.isPending}
          onChange={(e) =>
            assign.mutate(
              { id: q.id, userId: e.target.value || null },
              {
                onSuccess: (d) => toast.success(d.assignee ? t("assign") + ": " + d.assignee.name : t("unassigned")),
                onError: (err) => toast.error(errorMessage(err)),
              },
            )
          }
        >
          <option value="">{t("unassigned")}</option>
          {people.map((u) => (
            <option key={u.id} value={u.id}>
              {u.id === user?.id ? `${u.name} (${t("you")})` : u.name}
            </option>
          ))}
        </Select>
      ) : (
        <p id="iq-assign" className="text-ink">
          {q.assignee?.name ?? t("unassigned")}
        </p>
      )}
    </DrawerSection>
  );
}

function NotesSection({ q, canManage }) {
  const t = useTranslations("inquiries");
  const d = useDates();
  const errorMessage = useErrorMessage();
  const addNote = useAddInquiryNote();
  const [text, setText] = useState("");
  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    addNote.mutate(
      { id: q.id, body: text.trim() },
      {
        onSuccess: () => {
          setText("");
          toast.success(t("toast.noteAdded"));
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };
  return (
    <DrawerSection title={t("d.notes")} hint={t("d.notesHint")}>
      {q.notes.map((n) => (
        <div key={n.id} className="grid gap-1 rounded-[14px] border border-line bg-surface-2 px-3.5 py-3">
          <p dir="auto" className="text-[0.93rem] whitespace-pre-wrap [overflow-wrap:anywhere]">
            {n.body}
          </p>
          <small className="text-[0.8rem] text-muted">
            <bdi>{n.by?.name ?? "—"}</bdi> · {d.dateTime(n.at)}
          </small>
        </div>
      ))}
      {canManage && (
        <form onSubmit={submit} className="grid gap-2">
          <label htmlFor="iq-note" className="sr-only">
            {t("d.notePh")}
          </label>
          <textarea id="iq-note" rows={2} maxLength={1000} dir="auto" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("d.notePh")} className={textarea} />
          <div>
            <Button type="submit" size="sm" variant="secondary" loading={addNote.isPending} disabled={!text.trim()}>
              <Plus aria-hidden />
              {t("d.addNote")}
            </Button>
          </div>
        </form>
      )}
    </DrawerSection>
  );
}

function HistorySection({ q }) {
  const label = useChoiceLabel();
  const t = useTranslations("inquiries");
  const d = useDates();
  const line = (h) => {
    switch (h.type) {
      case "received":
        return t("h.received", { name: q.client.name });
      case "assigned":
        return t("h.assigned", { who: h.data.whoName || "—" });
      case "scheduled":
        return t("h.scheduled", { when: d.booked(h.data) });
      case "closed":
        return t("h.closed", { outcome: label("outcome", h.data.outcome) });
      default:
        return t(`h.${h.type}`);
    }
  };
  return (
    <DrawerSection title={t("d.history")}>
      <ol className="grid">
        {q.history.map((h, i) => (
          <li key={h.id} className="relative grid grid-cols-[22px_minmax(0,1fr)] gap-2.5 pb-3.5">
            {i < q.history.length - 1 && <span className="absolute bottom-0 start-[10px] top-[18px] w-0.5 bg-line" aria-hidden />}
            <i className="mx-[5px] mt-[5px] size-3 rounded-full border-2 border-gold-ink bg-surface" aria-hidden />
            <div>
              <p className="text-[0.92rem] leading-snug text-ink">
                <bdi>{line(h)}</bdi>
              </p>
              <small className="block text-[0.8rem] text-muted">
                {d.dateTime(h.at)}
                {h.by && (
                  <>
                    {" · "}
                    <bdi>{h.by.name}</bdi>
                  </>
                )}
              </small>
            </div>
          </li>
        ))}
      </ol>
    </DrawerSection>
  );
}

// ---------------------------------------------------------------- the two forms

function InlineForm({ title, onSubmit, children }) {
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3 rounded-2xl border border-gold bg-gold-soft p-4 [&_input]:bg-surface [&_select]:bg-surface [&_textarea]:bg-surface">
      <h3 className="font-display text-[1.1rem] text-ink">{title}</h3>
      {children}
    </form>
  );
}

function ScheduleForm({ q, onDone }) {
  const t = useTranslations("inquiries");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorMessage = useErrorMessage();
  const { user } = useAuth();
  const options = useInquiryOptions();
  const schedule = useScheduleViewing();
  const slots = useChoices("slot", [q.schedule?.slot, q.timeSlot]);
  const today = isoDay(new Date());
  const closedDay = (iso) => Boolean(iso) && CLOSED_WEEKDAYS.includes(toDate(iso).getDay());
  const firstDate = () => {
    let date = q.schedule?.date ?? (q.preferredDate && q.preferredDate >= today ? q.preferredDate : today);
    for (let i = 0; i < 7 && closedDay(date); i++) date = isoDay(new Date(toDate(date).getTime() + DAY + DAY / 2));
    return date;
  };
  const [v, setV] = useState(() => ({
    date: firstDate(),
    slot: q.schedule?.slot ?? q.timeSlot ?? slots[0]?.[0] ?? "",
    time: q.schedule?.time ?? "",
    withId: q.schedule?.with?.id ?? q.assignee?.id ?? user?.id ?? "",
    note: "",
  }));
  const [error, setError] = useState("");
  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    if (!v.date || v.date < today) return setError(t("sch.past"));
    setError("");
    schedule.mutate(
      { id: q.id, ...v, note: v.note.trim() || undefined },
      {
        onSuccess: (d) => {
          toast.success(t("h.scheduled", { when: `${format.dateTime(toDate(d.schedule.date), { weekday: "short", day: "numeric", month: "short" })}` }));
          onDone();
        },
        onError: (err) => setError(errorMessage(err)),
      },
    );
  };
  return (
    <InlineForm title={t("sch.title")} onSubmit={submit}>
      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <Field label={t("sch.date")} htmlFor="sch-date">
          <Input id="sch-date" type="date" min={today} value={v.date} onChange={set("date")} required aria-invalid={Boolean(error) && v.date < today} />
        </Field>
        <Field label={t("sch.slot")} htmlFor="sch-slot">
          <Select id="sch-slot" value={v.slot} onChange={set("slot")}>
            {slots.map(([s, text]) => (
              <option key={s} value={s}>
                {text}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={`${t("sch.exact")} (${t("sch.optional")})`} htmlFor="sch-time">
          <Input id="sch-time" type="time" step={900} value={v.time} onChange={set("time")} />
        </Field>
        <Field label={t("sch.who")} htmlFor="sch-who">
          <Select id="sch-who" value={v.withId} onChange={set("withId")}>
            {(options.data?.team ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={`${t("sch.note")} (${t("sch.optional")})`} htmlFor="sch-note" className="col-span-2 max-sm:col-span-1">
          <textarea id="sch-note" rows={2} maxLength={1000} dir="auto" value={v.note} onChange={set("note")} className={textarea} />
        </Field>
      </div>
      {closedDay(v.date) && (
        <p className="flex items-start gap-2 text-[0.88rem] text-warning">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("sch.closedDay", { day: format.dateTime(toDate(v.date), { weekday: "long" }) })}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[0.88rem] text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" size="sm" loading={schedule.isPending}>
          <CalendarDays aria-hidden />
          {t("sch.save")}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          {tc("cancel")}
        </Button>
      </div>
    </InlineForm>
  );
}

function CloseForm({ q, onDone }) {
  const t = useTranslations("inquiries");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const closeReq = useCloseInquiry();
  const outcomes = useChoices("outcome");
  const outcomeLabel = useChoiceLabel();
  // The usual outcome for this request, when it's offered
  const usual = q.kind === "viewing" ? (q.schedule ? "done" : "noresp") : "answered";
  const [outcome, setOutcome] = useState(() => (outcomes.some(([c]) => c === usual) ? usual : (outcomes[0]?.[0] ?? usual)));
  const [note, setNote] = useState("");
  const submit = (e) => {
    e.preventDefault();
    closeReq.mutate(
      { id: q.id, outcome, note: note.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(t("h.closed", { outcome: outcomeLabel("outcome", outcome) }));
          onDone();
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };
  return (
    <InlineForm title={t("cl.title")} onSubmit={submit}>
      <Field label={t("d.outcome")} htmlFor="cl-outcome">
        <Select id="cl-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          {outcomes.map(([o, text]) => (
            <option key={o} value={o}>
              {text}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={`${t("cl.note")} (${t("sch.optional")})`} htmlFor="cl-note">
        <textarea id="cl-note" rows={2} maxLength={1000} dir="auto" value={note} onChange={(e) => setNote(e.target.value)} className={textarea} />
      </Field>
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" size="sm" loading={closeReq.isPending}>
          <Check aria-hidden />
          {t("d.closeReq")}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          {tc("cancel")}
        </Button>
      </div>
    </InlineForm>
  );
}
