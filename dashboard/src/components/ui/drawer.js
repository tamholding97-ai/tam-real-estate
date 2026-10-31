"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "./button";

// Shares the dialogs' rule: only the top one answers Escape, and the page scrolls again when the last closes
const openDrawers = [];

/**
 * The prototype's side drawer: slides in from the end edge over a scrim, with a title, a line of
 * `meta` under it, a scrolling body and `footer` actions pinned at the bottom. Full width on phones.
 */
export function Drawer({ open, onClose, title, meta, footer, children, closeLabel = "Close" }) {
  const titleId = useId();
  const panelRef = useRef(null);
  // On document.body: the page's animated <main> would otherwise hold the fixed panel inside it
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    openDrawers.push(titleId);
    // An Escape already used inside (a dropdown list, a dialog on top) doesn't close the drawer
    const onKey = (e) => e.key === "Escape" && !e.defaultPrevented && openDrawers.at(-1) === titleId && !document.querySelector("[role=dialog][aria-modal=true]:not([data-drawer])") && onCloseRef.current?.();
    document.addEventListener("keydown", onKey);
    const previous = document.activeElement;
    panelRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      openDrawers.splice(openDrawers.indexOf(titleId), 1);
      if (openDrawers.length === 0) document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open, titleId]);

  if (!open || !mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <div className="bg-scrim animate-view fixed inset-0 [animation-duration:.3s]" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-drawer
        tabIndex={-1}
        className="animate-drawer fixed inset-y-0 end-0 flex w-[min(580px,100vw)] flex-col bg-surface pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[var(--shadow-float)] outline-none"
      >
        <div className="flex items-start justify-between gap-3.5 border-b border-line px-6 pb-4 pt-5 max-sm:px-4">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-[1.5rem] leading-tight text-ink [overflow-wrap:anywhere] [html[lang=ar]_&]:text-[1.35rem] [html[lang=ar]_&]:font-semibold">
              {title}
            </h2>
            {meta && <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
          </div>
          <Button variant="secondary" size="icon" onClick={onClose} aria-label={closeLabel} className="shrink-0">
            <X className="size-4" />
          </Button>
        </div>
        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain px-6 pb-7 pt-5 max-sm:px-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-surface px-6 py-3.5 max-sm:px-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** A titled part of a drawer (Client, Property, Request …) */
export function DrawerSection({ title, hint, children }) {
  return (
    <section className="grid gap-3">
      <h3 className="caps !text-[0.74rem] font-bold text-muted [html[lang=ar]_&]:!text-[0.88rem]">{title}</h3>
      {hint && <p className="-mt-1.5 text-[0.86rem] text-muted">{hint}</p>}
      {children}
    </section>
  );
}
