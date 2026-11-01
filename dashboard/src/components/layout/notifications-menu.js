"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Bell, UserPlus } from "lucide-react";
import { useAuth } from "@/features/auth/auth-provider";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { membersService } from "@/services/members.service";

const SEEN_KEY = "tam.notifications.seenAt";

// Never marked as read here: the last week counts as new
const FIRST_LOOK = 7 * 24 * 60 * 60 * 1000;

function readSeen(userId) {
  try {
    return Number(localStorage.getItem(`${SEEN_KEY}.${userId}`)) || Date.now() - FIRST_LOOK;
  } catch {
    return Date.now() - FIRST_LOOK;
  }
}

/**
 * The top bar's bell: the newest website accounts, the ones since "Mark all as read" in bold, with
 * their count on the bell. Inquiries, chats and downloads join this list when their pages are built
 * (BUILD-PLAN.md phase 3). What was read is remembered per admin in this browser.
 */
export function NotificationsMenu() {
  const t = useTranslations("topbar");
  const locale = useLocale();
  const format = useFormatter();
  const router = useRouter();
  const { user, can } = useAuth();
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(() => Date.now() - FIRST_LOOK);
  const ref = useRef(null);

  useEffect(() => {
    if (user?.id) setSeenAt(readSeen(user.id));
  }, [user?.id]);

  const { data } = useQuery({
    queryKey: ["notifications", "newAccounts", locale],
    queryFn: () => membersService.list({ sortBy: "createdAt", sortDir: "desc", pageSize: 12 }),
    enabled: can("members.view"),
    refetchInterval: 120_000,
  });
  const items = (data?.items ?? []).map((m) => ({ ...m, unread: new Date(m.createdAt).getTime() > seenAt }));
  const unread = items.filter((i) => i.unread).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const markRead = () => {
    const now = Date.now();
    setSeenAt(now);
    try {
      localStorage.setItem(`${SEEN_KEY}.${user.id}`, String(now));
    } catch {}
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t("notifications")}
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative grid size-10 place-items-center rounded-full border border-line-2 bg-surface text-brand transition-colors hover:border-brand hover:bg-brand hover:text-on-brand"
      >
        <Bell className="size-[18px]" strokeWidth={1.6} />
        {unread > 0 && (
          <span className="absolute -end-[3px] -top-[3px] grid h-[19px] min-w-[19px] place-items-center rounded-full bg-gold px-[5px] text-[11px] font-bold text-on-gold shadow-[0_0_0_2px_var(--color-paper)]">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          role="menu"
          className="animate-rise absolute end-0 top-[calc(100%+10px)] z-[60] w-[min(380px,calc(100vw-32px))] rounded-[18px] border border-line-2 bg-surface p-2 shadow-[var(--shadow-float)] [animation-duration:.25s] max-[560px]:fixed max-[560px]:inset-x-4 max-[560px]:top-[70px] max-[560px]:w-auto"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2.5 border-b border-line px-2.5 pb-2.5 pt-2">
            <b className="font-semibold">{t("notifications")}</b>
            {unread > 0 && (
              <button type="button" onClick={markRead} className="text-[0.92rem] text-gold-ink underline underline-offset-4 hover:text-brand">
                {t("markRead")}
              </button>
            )}
          </div>
          <div className="max-h-[min(420px,60vh)] overflow-y-auto">
            {items.length === 0 && <p className="px-3 py-6 text-center text-[0.92rem] text-muted">{t("noNotifications")}</p>}
            {items.map((m) => (
              <button
                key={m.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  router.push(`/members?open=${m.id}`);
                }}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-[11px] rounded-xl p-2.5 text-start text-ink hover:bg-surface-3"
              >
                <span className="grid size-[34px] place-items-center rounded-[11px] bg-gold-soft text-gold-ink">
                  <UserPlus className="size-[17px]" aria-hidden />
                </span>
                <span className="min-w-0">
                  <p className={cn("text-[0.9rem] leading-snug", m.unread && "font-semibold")}>{t("newAccount", { name: m.name })}</p>
                  <small className="block truncate text-[0.78rem] text-muted">
                    <span dir="ltr">{m.email}</span> · {format.relativeTime(new Date(m.createdAt))}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
