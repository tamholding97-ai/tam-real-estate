"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { AlertCircle, ArrowRight, CalendarDays, CheckCircle2, Download, ExternalLink, MessageSquare, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Spinner } from "@/components/ui/spinner";
import { StateMessage } from "@/components/ui/state-message";
import { useAuth } from "@/features/auth/auth-provider";
import { useErrorMessage } from "@/hooks/use-error-message";
import { Link } from "@/i18n/navigation";
import { WEBSITE_URL } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { useOverview } from "../hooks/use-overview";
import { useChoiceLabel } from "@/features/lists/hooks/use-lists";

// The office is closed on Fridays (0 = Sunday). Contact & Working Hours will set this.
const CLOSED_WEEKDAYS = [5];
const STAGES = ["new", "contacted", "scheduled", "closed"];
const STAGE_COLOR = { new: "bg-gold", contacted: "bg-accent", scheduled: "bg-violet", closed: "bg-muted/45" };
const DAY = 86_400_000;

/** YYYY-MM-DD in the computer's time zone */
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (iso) => new Date(`${iso}T00:00:00`);
const firstName = (name = "") => name.trim().split(/\s+/)[0] ?? "";

/**
 * Overview, as in the prototype: what came in from tam.com.qa. Four tiles, requests per day and where they
 * stand, what needs a reply and the viewing schedule, requests by property and the latest sign-ups.
 */
export function OverviewView() {
  const t = useTranslations("overview");
  const tc = useTranslations("common");
  const tb = useTranslations("topbar");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const { user } = useAuth();
  const { data, isPending, isError, error, refetch } = useOverview();
  const errorMessage = useErrorMessage();

  const hour = now.getHours();
  const header = (
    <PageHeader
      eyebrow={format.dateTime(now, { weekday: "long", day: "numeric", month: "long" })}
      title={t(`greeting.${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}`, { name: firstName(user?.name) })}
      description={t("description")}
      actions={
        <a href={WEBSITE_URL} target="_blank" rel="noopener" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          {tb("viewSite")}
          <ExternalLink className="rtl:-scale-x-100" aria-hidden />
        </a>
      }
    />
  );
  if (isPending)
    return (
      <>
        {header}
        <Panel className="grid h-72 place-items-center">
          <Spinner label={tc("loading")} />
        </Panel>
      </>
    );
  if (isError)
    return (
      <>
        {header}
        <Panel>
          <StateMessage icon={AlertCircle} title={t("loadFailed")} description={errorMessage(error)} action={<Button variant="secondary" onClick={() => refetch()}>{tc("retry")}</Button>} />
        </Panel>
      </>
    );
  if (!data.requests)
    return (
      <>
        {header}
        <Panel>
          <StateMessage icon={MessageSquare} title={t("noAccess")} />
        </Panel>
      </>
    );

  const { requests, clients, downloads } = data;
  return (
    <>
      {header}
      <div className="flex flex-col gap-5">
        <Tiles requests={requests} clients={clients} downloads={downloads} now={now} />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <RequestsChart days={requests.perDay} />
          <StatusCard byStage={requests.byStage} />
        </div>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <NeedsReply items={requests.waiting} now={now} />
          <ViewingSchedule items={requests.schedule} now={now} />
        </div>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <ByProperty rows={requests.byProperty} removed={requests.removedListings} onSite={requests.listingsOnSite} />
          <LatestSignups items={clients.latest} now={now} />
        </div>
      </div>
    </>
  );
}

/** "Thursday 5 Nov · 17:30" / "… · Evening" */
function useWhen() {
  const label = useChoiceLabel();
  const format = useFormatter();
  return ({ date, slot, time }) => {
    const day = format.dateTime(toDate(date), { weekday: "short", day: "numeric", month: "short" });
    const at = time ? format.dateTime(new Date(`${date}T${time}:00`), { hour: "numeric", minute: "2-digit" }) : label("slot", slot, { short: true });
    return `${day} · ${at}`;
  };
}

// ---------------------------------------------------------------- the four tiles

function Tiles({ requests, clients, downloads, now }) {
  const t = useTranslations("overview");
  const format = useFormatter();
  const tn = useTranslations("nav.items");
  const when = useWhen();
  const late = requests.oldestNewAt && now - new Date(requests.oldestNewAt) > DAY;
  const tiles = [
    {
      href: "/inquiries?stage=new",
      band: true,
      icon: MessageSquare,
      label: t("kpi.new"),
      value: requests.new,
      foot: requests.oldestNewAt ? (
        <span className={cn(late && "text-[#ffd58a]")}>{t("kpi.newFoot", { ago: format.relativeTime(new Date(requests.oldestNewAt), now) })}</span>
      ) : (
        t("kpi.newNone")
      ),
    },
    { href: "/inquiries?stage=scheduled", icon: CalendarDays, label: t("kpi.views"), value: requests.upcoming, foot: requests.next ? t("kpi.viewsFoot", { when: when(requests.next) }) : t("kpi.viewsNone") },
    {
      href: "/members",
      icon: Users,
      label: t("kpi.clients"),
      value: clients.total,
      foot: t.rich("kpi.clientsFoot", { n: format.number(clients.newThisMonth), b: (s) => <b className="font-semibold text-ink-2">{s}</b> }),
    },
    { href: "/company-profiles", icon: Download, label: t("kpi.downloads"), value: downloads.last30Days, foot: t("kpi.downloadsFoot") },
  ];
  return (
    <section aria-label={tn("overview")} className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 max-[420px]:grid-cols-1">
      {tiles.map((tile) => (
        <Link
          key={tile.label}
          href={tile.href}
          className={cn(
            "group relative grid min-h-[150px] content-between gap-4 overflow-hidden rounded-[var(--radius-panel)] border p-[22px] transition-[transform,box-shadow] duration-500 ease-soft hover:-translate-y-[3px] hover:shadow-[var(--shadow-float)] max-sm:min-h-0 max-sm:gap-2.5 max-sm:p-4",
            tile.band
              ? "prism-top border-transparent bg-band text-[#eaf6fa] after:pointer-events-none after:absolute after:-top-[90px] after:-end-[70px] after:size-[220px] after:rounded-full after:bg-[radial-gradient(circle,rgb(18_180_201/0.45),transparent_68%)]"
              : "border-line bg-surface text-ink shadow-[var(--shadow-panel)]",
          )}
        >
          <span className="flex items-center justify-between gap-3">
            <span className={cn("caps !text-[0.78rem] font-semibold [html[lang=ar]_&]:!text-[0.92rem] max-sm:!text-[0.7rem]", tile.band ? "text-[#eaf6fa]/80" : "text-ink-2")}>{tile.label}</span>
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl max-sm:hidden", tile.band ? "bg-white/10 text-white" : "bg-accent-soft text-accent")}>
              <tile.icon className="size-5" strokeWidth={1.6} aria-hidden />
            </span>
          </span>
          <span className={cn("font-display text-[clamp(2.2rem,1.7rem+1.2vw,2.8rem)] leading-none tabular-nums max-sm:text-[2rem]", tile.band ? "text-prism" : "text-ink")}>
            {format.number(tile.value)}
          </span>
          <span className={cn("relative text-[0.86rem] leading-snug", tile.band ? "text-[#eaf6fa]/75" : "text-muted")}>{tile.foot}</span>
        </Link>
      ))}
    </section>
  );
}

// ---------------------------------------------------------------- cards

function Card({ title, sub, action, footer, className, children }) {
  return (
    <Panel className={cn("flex flex-col", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-[22px] pt-5 max-sm:px-4 max-sm:pt-[18px]">
        <div className="min-w-0">
          <h2 className="font-display text-[1.28rem] leading-tight text-ink [html[lang=ar]_&]:text-[1.15rem] [html[lang=ar]_&]:font-semibold">{title}</h2>
          {sub && <p className="mt-[3px] text-[0.88rem] text-muted">{sub}</p>}
        </div>
        {action}
      </div>
      <div className="px-[22px] pb-[22px] pt-[18px] max-sm:p-4">{children}</div>
      {footer && <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-line px-[22px] py-3.5 text-[0.86rem] text-muted max-sm:px-4">{footer}</div>}
    </Panel>
  );
}

function MoreLink({ href, children }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-[7px] py-1 text-[0.84rem] font-semibold text-accent">
      {children}
      <ArrowRight className="size-[15px] transition-transform duration-300 group-hover:translate-x-[3px] rtl:-scale-x-100 rtl:group-hover:-translate-x-[3px]" aria-hidden />
    </Link>
  );
}

/** A row in a card's list: avatar or tag, two lines, and what goes on the side */
function Row({ href, lead, title, sub, side, ltrSub }) {
  return (
    <Link href={href} className="-mx-2.5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-line px-2.5 py-3 text-ink transition-colors first:border-t-0 hover:bg-surface-2">
      <span className="flex min-w-0 items-center gap-3">
        {lead}
        <span className="grid min-w-0 leading-snug">
          <b className="truncate font-semibold">
            <bdi>{title}</bdi>
          </b>
          <small className="truncate text-[0.85rem] text-muted" dir={ltrSub ? "ltr" : undefined}>
            {sub}
          </small>
        </span>
      </span>
      <span className="grid justify-items-end gap-1 text-end text-[0.85rem] text-muted">{side}</span>
    </Link>
  );
}

// ---------------------------------------------------------------- requests per day

function RequestsChart({ days }) {
  const t = useTranslations("overview");
  const format = useFormatter();
  const [hover, setHover] = useState(-1);
  // On narrow screens the chart scrolls: start at today
  const scroller = useRef(null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);
  const total = days.reduce((sum, d) => sum + d.viewing + d.enquiry, 0);
  const dayLabel = (iso, opts = { day: "numeric", month: "short" }) => format.dateTime(toDate(iso), opts);

  const W = 720, H = 230, ml = 28, mr = 6, mt = 10, mb = 28;
  const iw = W - ml - mr, ih = H - mt - mb, n = days.length;
  const max = Math.max(1, ...days.map((d) => d.viewing + d.enquiry));
  const top = Math.max(4, Math.ceil(max / 2) * 2);
  const step = iw / n, bw = Math.min(16, step * 0.62), base = mt + ih;
  const y = (v) => base - (v / top) * ih;
  const tip = hover > -1 ? days[hover] : null;

  return (
    <Card
      title={t("chart.title")}
      sub={`${t("chart.sub")} · ${t("chart.total", { count: total })}`}
      action={
        <div className="flex flex-wrap gap-x-[18px] gap-y-2 text-[0.85rem] text-ink-2">
          {[["chart-a", "viewing"], ["chart-b", "enquiry"]].map(([color, kind]) => (
            <span key={kind} className="inline-flex items-center gap-[7px]">
              <i className={cn("size-2.5 rounded-[3px]", color === "chart-a" ? "bg-chart-a" : "bg-chart-b")} />
              {t(`kinds.${kind}`)}
            </span>
          ))}
        </div>
      }
    >
      <div className="relative" dir="ltr" onMouseLeave={() => setHover(-1)}>
        <div ref={scroller} className="scrollbar-thin overflow-x-auto overscroll-x-contain">
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full min-w-[560px] overflow-visible" aria-hidden>
            {[0, top / 2, top].map((v) => (
              <g key={v}>
                <line x1={ml} x2={W - mr} y1={y(v)} y2={y(v)} className="stroke-grid" />
                <text x={ml - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-[11px]">
                  {format.number(v)}
                </text>
              </g>
            ))}
            {days.map((d, i) => {
              const x = ml + i * step + (step - bw) / 2;
              const hv = (d.viewing / top) * ih, he = (d.enquiry / top) * ih;
              return (
                <g key={d.day} onMouseEnter={() => setHover(i)} className={cn(hover === i && "opacity-80")}>
                  <rect x={ml + i * step} y={mt} width={step} height={ih} fill="transparent" />
                  {d.viewing > 0 && <rect x={x} y={base - hv} width={bw} height={hv} rx={3} className="fill-chart-a" />}
                  {d.enquiry > 0 && <rect x={x} y={base - hv - he - (d.viewing ? 2 : 0)} width={bw} height={he} rx={3} className="fill-chart-b" />}
                  {(n - 1 - i) % 7 === 0 && (
                    <text x={ml + i * step + step / 2} y={H - 8} textAnchor={i === n - 1 ? "end" : i === 0 ? "start" : "middle"} className="fill-muted text-[11px]">
                      {i === n - 1 ? t("chart.today") : dayLabel(d.day)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        {tip && (
          <div
            role="presentation"
            style={{ left: `clamp(0px, calc(${((ml + (hover + 0.5) * step) / W) * 100}% - 80px), calc(100% - 160px))`, top: `${(y(tip.viewing + tip.enquiry) / H) * 100}%` }}
            className="pointer-events-none absolute z-[5] w-40 -translate-y-[calc(100%+14px)] rounded-xl border border-line-2 bg-surface px-3 py-2.5 text-[0.84rem] leading-[1.45] text-ink shadow-[var(--shadow-float)]"
            dir="auto"
          >
            <b className="mb-1 block">{dayLabel(tip.day, { weekday: "short", day: "numeric", month: "short" })}</b>
            {t("kinds.viewing")}: {format.number(tip.viewing)}
            <br />
            {t("kinds.enquiry")}: {format.number(tip.enquiry)}
          </div>
        )}
      </div>
      {/* The same figures for screen readers */}
      <table className="sr-only">
        <caption>{t("chart.table")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("chart.day")}</th>
            <th scope="col">{t("kinds.viewing")}</th>
            <th scope="col">{t("kinds.enquiry")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">{dayLabel(d.day)}</th>
              <td>{d.viewing}</td>
              <td>{d.enquiry}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

// ---------------------------------------------------------------- where requests stand

function StatusCard({ byStage }) {
  const t = useTranslations("overview");
  const format = useFormatter();
  const total = STAGES.reduce((sum, s) => sum + byStage[s], 0);
  return (
    <Card title={t("status.title")} sub={`${t("status.sub")} · ${t("status.requests", { count: total })}`}>
      <div role="img" aria-label={STAGES.map((s) => `${t(`status.${s}`)}: ${byStage[s]}`).join(", ")} className="flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-surface-3">
        {STAGES.map((s) => byStage[s] > 0 && <span key={s} className={cn("h-full min-w-[3px]", STAGE_COLOR[s])} style={{ flex: byStage[s] }} />)}
      </div>
      <div className="mt-4 grid gap-0.5">
        {STAGES.map((s) => (
          <Link key={s} href={`/inquiries?stage=${s}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-2.5 text-[0.95rem] text-ink transition-colors hover:bg-surface-3">
            <i className={cn("size-2.5 rounded-[3px]", STAGE_COLOR[s])} />
            <span>
              {t(`status.${s}`)} <span className="text-[0.85rem] text-muted">{format.number(total ? byStage[s] / total : 0, { style: "percent" })}</span>
            </span>
            <b className="font-display text-[1.2rem] font-normal tabular-nums">{format.number(byStage[s])}</b>
          </Link>
        ))}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- needs a reply

function NeedsReply({ items, now }) {
  const t = useTranslations("overview");
  const format = useFormatter();
  return (
    <Card title={t("reply.title")} sub={t("reply.sub")} action={<MoreLink href="/inquiries?stage=new">{t("reply.all")}</MoreLink>}>
      {items.length ? (
        <div>
          {items.map((q) => (
            <Row
              key={q.id}
              href={`/inquiries?open=${q.id}`}
              lead={<Avatar name={q.client.name} />}
              title={q.client.name}
              sub={`${t(`kind.${q.kind}`)} · ${q.property}`}
              side={
                <>
                  <span className={cn(now - new Date(q.at) > DAY && "font-semibold text-warning")}>{format.relativeTime(new Date(q.at), now)}</span>
                  <span className="font-mono text-[0.8rem] whitespace-nowrap" dir="ltr">
                    {q.ref}
                  </span>
                </>
              }
            />
          ))}
        </div>
      ) : (
        <p className="text-muted">{t("reply.none")}</p>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- viewing schedule

function ViewingSchedule({ items, now }) {
  const label = useChoiceLabel();
  const t = useTranslations("overview");
  const format = useFormatter();
  const today = isoDay(now);
  const strip = useMemo(() => Array.from({ length: 14 }, (_, i) => isoDay(new Date(toDate(today).getTime() + i * DAY + DAY / 2))), [today]);
  const byDay = useMemo(() => items.reduce((acc, q) => ({ ...acc, [q.date]: [...(acc[q.date] ?? []), q] }), {}), [items]);
  // Opens on the first day with a booking
  const [picked, setPicked] = useState(null);
  const selected = picked && strip.includes(picked) ? picked : (strip.find((d) => byDay[d]) ?? today);
  const closed = (iso) => CLOSED_WEEKDAYS.includes(toDate(iso).getDay());
  const closedNames = CLOSED_WEEKDAYS.map((wd) => format.dateTime(new Date(2026, 0, 4 + wd), { weekday: "long" })).join(", ");
  const list = byDay[selected] ?? [];

  return (
    <Card title={t("schedule.title")} sub={t("schedule.sub", { days: closedNames })}>
      <div className="grid grid-cols-7 gap-1.5 max-sm:grid-cols-[repeat(7,minmax(40px,1fr))] max-sm:overflow-x-auto">
        {strip.map((d) => {
          const count = byDay[d]?.length ?? 0;
          const isSel = d === selected;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setPicked(d)}
              aria-pressed={isSel}
              aria-label={[format.dateTime(toDate(d), { dateStyle: "full" }), count && t("schedule.viewings", { count })].filter(Boolean).join(" · ")}
              className={cn(
                "grid justify-items-center gap-0.5 rounded-xl border px-1 pb-2 pt-[9px] text-[0.78rem] leading-tight transition-colors hover:border-accent",
                isSel
                  ? "border-brand bg-brand text-on-brand"
                  : closed(d)
                    ? "border-line bg-[repeating-linear-gradient(135deg,var(--color-surface-2)_0_6px,var(--color-surface-3)_6px_12px)] text-muted"
                    : "border-line bg-surface-2 text-ink",
                d === today && !isSel && "border-gold",
              )}
            >
              <span>{format.dateTime(toDate(d), { weekday: "short" })}</span>
              <b className="font-display text-[1.2rem] font-normal tabular-nums">{format.dateTime(toDate(d), { day: "numeric" })}</b>
              <span className="mt-[3px] flex h-1.5 gap-[3px]">
                {Array.from({ length: Math.min(count, 3) }, (_, i) => (
                  <i key={i} className={cn("size-1.5 rounded-full", isSel ? "bg-gold" : "bg-violet")} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <p className="caps mt-4 !text-[0.72rem] text-muted [html[lang=ar]_&]:!text-[0.85rem]">{format.dateTime(toDate(selected), { weekday: "long", day: "numeric", month: "long" })}</p>
      {list.length ? (
        <div className="mt-2">
          {list.map((q) => (
            <Row
              key={q.id}
              href={`/inquiries?open=${q.id}`}
              lead={
                <span className="inline-flex min-h-6 shrink-0 items-center rounded-full bg-violet-soft px-2.5 text-[0.78rem] font-semibold whitespace-nowrap tabular-nums text-violet">
                  {q.time ? format.dateTime(new Date(`${q.date}T${q.time}:00`), { hour: "numeric", minute: "2-digit" }) : label("slot", q.slot, { short: true })}
                </span>
              }
              title={q.client.name}
              sub={q.property}
              side={q.with && <Avatar name={q.with.name} className="size-7 text-[11px]" />}
            />
          ))}
        </div>
      ) : (
        <p className="mt-3.5 text-[0.88rem] text-muted">
          {closed(selected) ? t("schedule.closed", { day: format.dateTime(toDate(selected), { weekday: "long" }) }) : t("schedule.none")}
        </p>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- requests by property

function ByProperty({ rows, removed, onSite }) {
  const t = useTranslations("overview");
  const format = useFormatter();
  const max = Math.max(1, removed, ...rows.map((r) => r.count));
  const all = removed ? [...rows, { id: "removed", name: t("props.removed"), thumb: null, count: removed }] : rows;
  return (
    <Card
      title={t("props.title")}
      sub={t("props.sub")}
      action={<MoreLink href="/website/listings">{t("props.all")}</MoreLink>}
      footer={
        <>
          <CheckCircle2 className="size-[15px]" aria-hidden />
          {t("props.onSite", { count: onSite })}
        </>
      }
    >
      <div className="grid gap-3.5">
        {all.map((r) => (
          <div key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 max-sm:grid-cols-[minmax(0,1fr)_auto]">
            {r.thumb ? (
              // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
              <img src={r.thumb} alt="" className="h-[34px] w-[46px] shrink-0 rounded-[9px] bg-surface-3 object-cover max-sm:hidden" />
            ) : (
              <span className="h-[34px] w-[46px] shrink-0 rounded-[9px] bg-surface-3 max-sm:hidden" aria-hidden />
            )}
            <span className="grid min-w-0 leading-snug">
              <b className="truncate text-[0.92rem] font-semibold">{r.name}</b>
              <span className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-3">
                <span className="block h-full rounded-full bg-[image:var(--prism-ink)]" style={{ width: `${(r.count / max) * 100}%` }} />
              </span>
            </span>
            <span className="font-display text-[1.25rem] tabular-nums text-ink">{format.number(r.count)}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- latest sign-ups

function LatestSignups({ items, now }) {
  const t = useTranslations("overview");
  const format = useFormatter();
  return (
    <Card title={t("signups.title")} sub={t("signups.sub")} action={<MoreLink href="/members">{t("signups.all")}</MoreLink>}>
      {items.length ? (
        <div>
          {items.map((c) => (
            <Row
              key={c.id}
              href={`/members?open=${c.id}`}
              lead={<Avatar name={c.name} />}
              title={c.name}
              sub={c.email}
              ltrSub
              side={<span>{format.relativeTime(new Date(c.at), now)}</span>}
            />
          ))}
        </div>
      ) : (
        <p className="text-muted">{t("signups.none")}</p>
      )}
    </Card>
  );
}
