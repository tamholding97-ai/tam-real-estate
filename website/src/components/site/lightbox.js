"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Ic } from "./icons";

// Full-screen photos (the draft's lightbox): open(list, index) with list = [{ src, alt, cap }].

const LightboxContext = createContext({ open: () => {} });
export const useLightbox = () => useContext(LightboxContext);

const pad = (n) => (n < 10 ? "0" : "") + n;

export function LightboxProvider({ labels, children }) {
  const [list, setList] = useState([]);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const [visible, setVisible] = useState(false);
  const imgRef = useRef(null);
  const closeRef = useRef(null);
  const lastFocus = useRef(null);
  const swipeX = useRef(null);
  const rtl = () => document.documentElement.dir === "rtl";

  const open = useCallback((items, i = 0) => {
    lastFocus.current = document.activeElement;
    setList(items);
    setIndex(i);
    setShown(true);
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() => {
      setVisible(true);
      closeRef.current?.focus();
    });
  }, []);

  const close = useCallback(() => {
    setVisible(false);
    setTimeout(() => setShown(false), 400);
    document.documentElement.style.overflow = "";
    lastFocus.current?.focus?.({ preventScroll: true });
  }, []);

  const step = useCallback((d) => setIndex((i) => (i + d + list.length) % list.length), [list.length]);

  // Restart the photo's fade on every change
  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    img.classList.remove("swap");
    void img.offsetWidth;
    img.classList.add("swap");
  }, [index, list]);

  useEffect(() => {
    if (!shown) return;
    const onKey = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(rtl() ? -1 : 1);
      else if (e.key === "ArrowLeft") step(rtl() ? 1 : -1);
      else if (e.key === "Tab") {
        const f = [...document.querySelectorAll("#lb button")];
        const a = f[0];
        const z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shown, close, step]);

  const it = list[index];
  return (
    <LightboxContext.Provider value={{ open }}>
      {children}
      <div
        className={`lb${visible ? " open" : ""}`}
        id="lb"
        hidden={!shown}
        role="dialog"
        aria-modal="true"
        aria-label={labels.gallery}
        onClick={(e) => {
          if (e.target === e.currentTarget || e.target.classList.contains("lb__stage")) close();
        }}
        onPointerDown={(e) => {
          swipeX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeX.current === null) return;
          const dx = e.clientX - swipeX.current;
          swipeX.current = null;
          if (Math.abs(dx) > 50) {
            let fwd = dx < 0;
            if (rtl()) fwd = !fwd;
            step(fwd ? 1 : -1);
          }
        }}
      >
        <div className="lb__bar">
          <span className="lb__count" dir="ltr">
            {pad(index + 1)} / {pad(list.length)}
          </span>
          <button className="lb__btn" type="button" ref={closeRef} aria-label={labels.close} onClick={close}>
            <Ic id="i-close" />
          </button>
        </div>
        <div className="lb__stage">
          {it && <img ref={imgRef} src={it.src} alt={it.alt} />}
          <button className="lb__btn lb__prev" type="button" aria-label={labels.prev} onClick={() => step(-1)}>
            <Ic id="i-chev" />
          </button>
          <button className="lb__btn lb__next" type="button" aria-label={labels.next} onClick={() => step(1)}>
            <Ic id="i-chev" />
          </button>
        </div>
        <p className="lb__cap">{it?.cap}</p>
      </div>
    </LightboxContext.Provider>
  );
}
