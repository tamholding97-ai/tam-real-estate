"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "./button";

// The dialogs open now, the last on top: only the top one answers Escape, and the page behind
// scrolls again only when the last one closes (a confirmation can open over a form)
const openDialogs = [];

export function Dialog({ open, onClose, title, description, children, closeLabel = "Close", wide = false }) {
  const titleId = useId();
  const panelRef = useRef(null);
  // Latest onClose without re-running the effect: callers often pass a new function each render,
  // and re-running would move the focus back to the first field on every keystroke
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Once per opening: Escape closes, focus goes to the first field, the page behind stops scrolling
  useEffect(() => {
    if (!open) return;
    openDialogs.push(titleId);
    // An Escape already used inside (e.g. to close a dropdown list) doesn't close the dialog
    const onKey = (e) => e.key === "Escape" && !e.defaultPrevented && openDialogs.at(-1) === titleId && onCloseRef.current?.();
    document.addEventListener("keydown", onKey);
    const previous = document.activeElement;
    panelRef.current?.querySelector("input, select, textarea, button")?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      openDialogs.splice(openDialogs.indexOf(titleId), 1);
      if (openDialogs.length === 0) document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open, titleId]);

  if (!open) return null;

  // A dialog taller than the screen scrolls (the whole dialog, so lists opening inside it aren't cut off).
  // Rendered on <body>: opened from the top bar (its blur traps fixed children) or a drawer, it still
  // covers the whole screen, above the drawer (z-80).
  return createPortal(
    <div className="fixed inset-0 z-[90] overflow-y-auto">
      <div className="bg-scrim fixed inset-0" onClick={onClose} aria-hidden />
      <div className="pointer-events-none relative flex min-h-full items-center justify-center p-4">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={`animate-rise pointer-events-auto relative w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-[24px] border border-line bg-surface shadow-[var(--shadow-float)]`}
        >
          <div className="flex items-start justify-between gap-4 px-6 pt-6">
            <div>
              <h2 id={titleId} className="font-display text-[1.35rem] leading-tight">
                {title}
              </h2>
              {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label={closeLabel} className="-me-2 -mt-1">
              <X className="size-4" />
            </Button>
          </div>
          <div className="px-6 pb-6 pt-4">{children}</div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
