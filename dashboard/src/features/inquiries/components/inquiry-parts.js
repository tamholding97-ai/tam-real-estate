"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { CalendarDays, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const STAGES = ["new", "contacted", "scheduled", "closed"];
export const OUTCOMES = ["done", "deal", "answered", "notint", "noresp", "cancel"];
export const SLOTS = ["morning", "afternoon", "evening"];
// The prototype's status colours
export const STAGE_TONE = { new: "teal", contacted: "brand", scheduled: "violet", closed: "neutral" };
// The office is closed on Fridays (0 = Sunday). Contact & Working Hours will set this.
export const CLOSED_WEEKDAYS = [5];
export const DAY = 86_400_000;

/** YYYY-MM-DD in the computer's time zone */
export const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const toDate = (iso) => new Date(`${iso}T00:00:00`);
export const firstName = (name = "") => name.trim().split(/\s+/)[0] ?? "";
/** Waiting more than a day for a first reply */
export const isLate = (q, now = Date.now()) => q.stage === "new" && now - new Date(q.createdAt) > DAY;

export function StagePill({ stage }) {
  const t = useTranslations("inquiries.stages");
  return (
    <Badge tone={STAGE_TONE[stage]} dot>
      {t(stage)}
    </Badge>
  );
}

export function KindPill({ kind, short = false }) {
  const t = useTranslations("inquiries");
  const Icon = kind === "viewing" ? CalendarDays : MessageSquare;
  return (
    <span className="inline-flex min-h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-line-2 px-2.5 text-[0.78rem] font-semibold text-ink-2">
      <Icon className="size-[13px]" aria-hidden />
      {t(`${short ? "kindShort" : "kind"}.${kind}`)}
    </span>
  );
}

/** Formatting for days, times and booked viewings: "Tomorrow", "Thu, Nov 5 · 5:30 PM" */
export function useDates() {
  const t = useTranslations("inquiries");
  const format = useFormatter();
  const locale = useLocale();
  const day = (iso, opts = { weekday: "short", day: "numeric", month: "short" }) => format.dateTime(toDate(iso), opts);
  const time = (iso, hhmm) => format.dateTime(new Date(`${iso}T${hhmm}:00`), { hour: "numeric", minute: "2-digit" });
  /** Today / Tomorrow / Yesterday, otherwise the date */
  const relDay = (iso) => {
    const diff = Math.round((toDate(iso) - toDate(isoDay(new Date()))) / DAY);
    if (Math.abs(diff) > 1) return day(iso);
    const text = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(diff, "day");
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  };
  /** A booked viewing: "Thu, Nov 5 · 5:30 PM" (or the part of the day) */
  const booked = (s) => `${day(s.date)} · ${s.time ? time(s.date, s.time) : t(`slotsShort.${s.slot}`)}`;
  return { day, time, relDay, booked, dateTime: (iso) => format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" }) };
}
