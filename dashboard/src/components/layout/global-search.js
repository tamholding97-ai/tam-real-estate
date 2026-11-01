"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { useAuth } from "@/features/auth/auth-provider";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { membersService } from "@/services/members.service";
import { listingsService } from "@/services/properties.service";

/**
 * The top bar's search: clients (website accounts) and the website's properties, as you type. Arrow
 * keys move through the results, Enter opens one, Escape clears; "/" anywhere focuses it.
 */
export function GlobalSearch() {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const { can } = useAuth();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);
  const boxRef = useRef(null);
  const listId = useId();
  // The long hint doesn't fit on phones
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const term = useDebouncedValue(q.trim(), 250);
  const searching = term.length >= 2;

  const clients = useQuery({
    queryKey: ["search", "members", locale, term],
    queryFn: () => membersService.list({ search: term, pageSize: 5 }),
    enabled: searching && can("members.view"),
  });
  // The listings are a short list: fetched once, filtered here
  const listings = useQuery({
    queryKey: ["listings", locale],
    queryFn: listingsService.list,
    enabled: searching && can("website.content"),
  });

  const needle = term.toLowerCase();
  const groups = searching
    ? [
        {
          key: "clients",
          rows: (clients.data?.items ?? []).map((m) => ({
            id: `m-${m.id}`,
            href: `/members?open=${m.id}`,
            icon: <Avatar name={m.name} className="size-7 text-[12px]" />,
            title: m.name,
            sub: m.email,
            ltrSub: true,
          })),
        },
        {
          key: "properties",
          rows: (listings.data?.items ?? [])
            .filter((l) => [l.name, l.area, l.slug].some((v) => String(v ?? "").toLowerCase().includes(needle)))
            .slice(0, 5)
            .map((l) => ({
              id: `l-${l.id}`,
              href: `/website/listings/${l.id}`,
              icon: l.photos?.[0]?.previewThumb ? (
                // eslint-disable-next-line @next/next/no-img-element -- the website's or an uploaded photo
                <img src={l.photos[0].previewThumb} alt="" className="h-[34px] w-[46px] shrink-0 rounded-[9px] bg-surface-3 object-cover" />
              ) : (
                <span className="h-[34px] w-[46px] shrink-0 rounded-[9px] bg-surface-3" />
              ),
              title: l.name,
              sub: l.area,
            })),
        },
      ].filter((g) => g.rows.length > 0)
    : [];
  const rows = groups.flatMap((g) => g.rows);
  const loading = searching && (clients.isFetching || listings.isFetching);

  // "/" focuses the search (not while typing somewhere else)
  useEffect(() => {
    const onKey = (e) => {
      const typing = e.target.closest?.("input, textarea, select, [contenteditable=true]");
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // A click outside closes the results
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const go = (row) => {
    setQ("");
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    router.push(row.href);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      setQ("");
      setOpen(false);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && rows.length) {
      e.preventDefault();
      setActive((i) => (e.key === "ArrowDown" ? (i + 1) % rows.length : i <= 0 ? rows.length - 1 : i - 1));
    } else if (e.key === "Enter" && rows.length) {
      e.preventDefault();
      go(rows[active > -1 ? active : 0]);
    }
  };

  let index = -1;
  return (
    <div ref={boxRef} role="search" className="relative min-w-0 max-w-[440px] flex-1 max-[900px]:max-w-none">
      <Search className="pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
      <input
        ref={inputRef}
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        autoComplete="off"
        spellCheck={false}
        placeholder={t(narrow ? "placeholderShort" : "placeholder")}
        aria-label={t("label")}
        aria-controls={listId}
        aria-expanded={open && searching}
        role="combobox"
        aria-activedescendant={active > -1 ? `${listId}-${rows[active]?.id}` : undefined}
        className="h-11 w-full rounded-full border border-line-2 bg-surface pe-4 ps-[42px] text-[0.95rem] text-ink transition-[border-color,box-shadow] placeholder:text-muted/80 focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/15 max-[760px]:h-10"
      />
      {open && searching && (
        <div
          id={listId}
          role="listbox"
          className="animate-rise absolute inset-x-0 top-[calc(100%+8px)] z-[60] max-h-[min(460px,70vh)] overflow-y-auto rounded-[18px] border border-line-2 bg-surface p-2 shadow-[var(--shadow-float)] [animation-duration:.25s]"
        >
          {groups.map((g) => (
            <div key={g.key}>
              <h4 className="caps px-2.5 pb-1 pt-2.5 !text-[0.7rem] font-bold text-muted">{t(`groups.${g.key}`)}</h4>
              {g.rows.map((row) => {
                index += 1;
                const i = index;
                return (
                  <button
                    key={row.id}
                    id={`${listId}-${row.id}`}
                    type="button"
                    role="option"
                    aria-selected={active === i}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(row)}
                    className={cn("flex w-full items-center gap-[11px] rounded-[11px] px-2.5 py-[9px] text-start text-ink", active === i && "bg-surface-3")}
                  >
                    {row.icon}
                    <span className="grid min-w-0 leading-tight">
                      <b className="truncate font-semibold">{row.title}</b>
                      {row.sub && (
                        <small className="truncate text-[0.84rem] text-muted" dir={row.ltrSub ? "ltr" : undefined}>
                          {row.sub}
                        </small>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
          {!groups.length && <p className="px-3 py-4 text-center text-[0.92rem] text-muted">{loading ? t("searching") : t("none", { q: term })}</p>}
        </div>
      )}
    </div>
  );
}
