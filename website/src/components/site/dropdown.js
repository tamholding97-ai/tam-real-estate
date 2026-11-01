"use client";

import { useEffect, useRef, useState } from "react";
import { Ic } from "./icons";

/**
 * The draft's drop-down list (.dd): a button that opens a list of options, each with an icon and a
 * count of matching properties. Keyboard: arrows, Home, End, Enter, Escape.
 * options: [{ value, text, ic?, n? }]; the label is a <label htmlFor={`${id}-dd`} id={`${id}-lbl`}>.
 */
export function Dropdown({ id, label, value, options, onChange, icon, disabled }) {
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(-1);
  const wrap = useRef(null);
  const btn = useRef(null);
  const panel = useRef(null);
  const cur = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[cur];
  const ic = icon ?? selected?.ic;

  const close = (focusBtn) => {
    setOpen(false);
    setShown(false);
    if (focusBtn) btn.current?.focus({ preventScroll: true });
  };
  const show = () => {
    if (disabled) return;
    setShown(true);
    setAct(cur);
    requestAnimationFrame(() => {
      setOpen(true);
      if (panel.current) {
        panel.current.scrollTop = 0;
        panel.current.focus({ preventScroll: true });
      }
    });
  };
  const pick = (v) => {
    close(true);
    if (v !== value) onChange(v);
  };

  useEffect(() => {
    if (!shown) return;
    const onDown = (e) => {
      if (!wrap.current?.contains(e.target)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [shown]);

  // Keep the active option in view
  useEffect(() => {
    const p = panel.current;
    const a = p?.children[act];
    if (!a) return;
    if (a.offsetTop < p.scrollTop) p.scrollTop = a.offsetTop - 6;
    else if (a.offsetTop + a.offsetHeight > p.scrollTop + p.clientHeight) p.scrollTop = a.offsetTop + a.offsetHeight - p.clientHeight + 6;
  }, [act]);

  const onKey = (e) => {
    const n = options.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAct((a) => Math.min(n - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAct((a) => Math.max(0, a - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setAct(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setAct(n - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (act > -1) pick(options[act].value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if (e.key === "Tab") close(false);
  };

  return (
    <div className={`dd${open ? " open" : ""}`} ref={wrap}>
      <button
        type="button"
        className="dd-btn"
        id={`${id}-dd`}
        ref={btn}
        aria-haspopup="listbox"
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-label={`${label ? `${label}: ` : ""}${selected?.text ?? ""}`}
        disabled={disabled}
        onClick={() => (shown ? close(true) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            show();
          }
        }}
      >
        <span className="dd-ic" aria-hidden="true" hidden={!ic}>
          {ic && <Ic id={ic} />}
        </span>
        <span className="dd-val">{selected?.text}</span>
        <Ic id="i-chevd" className="ic dd-chev" />
      </button>
      <div
        className="dd-panel"
        role="listbox"
        id={`${id}-list`}
        ref={panel}
        tabIndex={-1}
        hidden={!shown}
        aria-labelledby={`${id}-lbl`}
        aria-activedescendant={act > -1 ? `${id}-o${act}` : undefined}
        onKeyDown={onKey}
      >
        {options.map((o, i) => (
          <div
            key={o.value}
            className={`dd-opt${o.n === 0 ? " is-zero" : ""}${i === act ? " is-active" : ""}`}
            role="option"
            id={`${id}-o${i}`}
            aria-selected={i === cur}
            onClick={() => pick(o.value)}
            onMouseMove={() => i !== act && setAct(i)}
          >
            {o.ic && <Ic id={o.ic} />}
            <span className="dd-opt__t">{o.text}</span>
            {o.n != null && <span className="dd-n">{o.n}</span>}
            <Ic id="i-check" className="ic dd-check" />
          </div>
        ))}
      </div>
    </div>
  );
}
