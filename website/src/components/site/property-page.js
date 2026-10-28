"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EMAIL, PHONE, PHONE_TEL } from "@/content/site";
import { accountApi } from "@/lib/account-api";
import { href } from "@/lib/paths";
import { texts } from "@/lib/text";
import { pending, useAuth } from "./auth";
import { Ic } from "./icons";
import { useLightbox } from "./lightbox";
import { useListing } from "./listings";
import { fullName, listingWaUrl } from "./property-card";

// A property page's photos (open full screen) and its request card: send an enquiry or request a
// viewing (a free website account is needed; WhatsApp is open to everyone).

export function PropertyGallery({ locale, id }) {
  const t = texts(locale);
  const { open } = useLightbox();
  const l = useListing(id);
  if (!l?.photos.length) return null;
  const g = l.photos.slice(0, 5);
  const name = fullName(t, l);
  const all = l.photos.map((p, i, a) => ({ src: p.src, alt: name, cap: `${name} · ${i + 1} / ${a.length}` }));
  return (
    <div className={`pp-gallery n${g.length}`}>
      {g.map((p, i) => (
        <button
          key={`${p.src}-${i}`}
          className={`ppg${i === 0 ? " ppg--main" : ""}`}
          type="button"
          aria-label={t.X("photo", { n: i + 1, t: g.length })}
          onClick={() => open(all, i)}
        >
          <img src={i ? p.thumb : p.src} alt="" decoding="async" loading={i ? "lazy" : undefined} />
        </button>
      ))}
      {g.length > 1 && (
        <button className="ppg-all" type="button" onClick={() => open(all, 0)}>
          <Ic id="i-grid" />
          <span>{t.X("allPhotos", { n: g.length })}</span>
        </button>
      )}
    </div>
  );
}

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function RequestCard({ locale, id }) {
  const t = texts(locale);
  const { T, X } = t;
  const router = useRouter();
  const { user, setUser } = useAuth();
  const l = useListing(id);
  const [state, setState] = useState("idle"); // idle | form | done
  const [kind, setKind] = useState("viewing");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("morning");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const card = useRef(null);

  const openForm = (k) => {
    setKind(k);
    setErr({});
    if (date && date < todayStr()) setDate("");
    setState("form");
    if (window.matchMedia("(max-width: 1000px)").matches) card.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => document.getElementById(k === "viewing" ? "pr-date" : "pr-msg")?.focus({ preventScroll: true }), 350);
  };
  const toAccount = (k) => {
    pending.set({ kind: k, pid: id });
    router.push(href(locale, "account"));
  };
  const start = (k) => (user ? openForm(k) : toAccount(k));

  // Back from signing in: open the form that was asked for (?req=viewing|enquiry)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const req = q.get("req");
    if (req === "viewing" || req === "enquiry") {
      history.replaceState(null, "", window.location.pathname);
      setTimeout(() => openForm(req), 400);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const n = {};
    if (kind === "viewing" && (!date || date < todayStr())) n.date = X("err.date");
    if (kind === "enquiry" && msg.trim().length < 3) n.msg = X("err.message");
    setErr(n);
    if (n.date || n.msg) return;
    setBusy(true);
    const base = { propertySlug: l.id, message: msg.trim() };
    const r = kind === "viewing" ? await accountApi.requestViewing({ ...base, preferredDate: date, timeSlot: time }, locale) : await accountApi.sendEnquiry(base, locale);
    setBusy(false);
    if (r.ok) {
      setMsg("");
      setState("done");
    } else if (r.code === "AUTH_REQUIRED" || r.code === "TOKEN_INVALID" || r.code === "TOKEN_EXPIRED") {
      setUser(null);
      toAccount(kind);
    } else if (r.code === "DATE_IN_PAST") setErr({ date: X("err.date") });
    else setErr({ server: r.message || X("err.server") });
  };

  const first = (user?.name || "").split(/\s+/)[0];
  return (
    <aside className="pp-side">
      <div className="pp-card" id="ppCard" ref={card}>
        <div hidden={state !== "idle"}>
          <p className="pp-card__k">{T("pp.interested")}</p>
          <button className="btn btn--solid pp-card__btn" type="button" onClick={() => start("enquiry")}>
            <Ic id="i-mail" />
            <span>{T("pd.enq")}</span>
          </button>
          <button className="btn btn--line pp-card__btn" type="button" onClick={() => start("viewing")}>
            <Ic id="i-cal" />
            <span>{T("pd.wa")}</span>
          </button>
          <a className="btn btn--wa pp-card__btn" href={listingWaUrl(t, l)} target="_blank" rel="noopener">
            <svg aria-hidden="true">
              <use href="#b-wa" />
            </svg>
            <span>{T("pp.wa")}</span>
          </a>
          <p className="pp-card__lock" hidden={!!user}>
            <Ic id="i-lock" />
            <span>{T("pp.lock2")}</span>
          </p>
          <p className="pp-card__note">{T("pd.note2")}</p>
        </div>
        <form id="ppReq" hidden={state !== "form"} noValidate onSubmit={submit}>
          <p className="pp-card__k">{kind === "viewing" ? T("pd.wa") : T("pd.enq")}</p>
          <p className="pp-card__who">{user ? `${X("sendingAs", { n: user.name })} · ${user.email}` : ""}</p>
          <div className="field" hidden={kind !== "viewing"}>
            <label htmlFor="pr-date">{T("pp.date")}</label>
            <input id="pr-date" type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} aria-describedby="e-prdate" />
            <p className="err" id="e-prdate">
              {err.date}
            </p>
          </div>
          <div className="field" hidden={kind !== "viewing"}>
            <label htmlFor="pr-time">{T("pp.time")}</label>
            <select id="pr-time" value={time} onChange={(e) => setTime(e.target.value)}>
              {["morning", "afternoon", "evening"].map((k) => (
                <option key={k} value={k}>
                  {X(`t.${k}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pr-msg">{T("pp.msg")}</label>
            <textarea
              id="pr-msg"
              rows={4}
              maxLength={2000}
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder={X(kind === "viewing" ? "msgPhV" : "msgPhE")}
              aria-describedby="e-prmsg"
            />
            <p className="err" id="e-prmsg">
              {err.msg}
            </p>
          </div>
          <button className="btn btn--solid pp-card__btn" type="submit" disabled={busy}>
            <span>{T("pp.send")}</span>
          </button>
          <button className="linkbtn pp-card__cancel" type="button" onClick={() => setState("idle")}>
            {T("pp.cancel")}
          </button>
          <p className="err" role="alert">
            {err.server}
          </p>
        </form>
        <div className="pp-done" hidden={state !== "done"}>
          <span className="sent__ic">
            <Ic id="i-check" />
          </span>
          <p className="pp-card__k">{T("pp.doneTitle")}</p>
          <p>{X("doneReq", { n: first, c: user?.phone || user?.email || "" })}</p>
          <a className="btn btn--line pp-card__btn" href={listingWaUrl(t, l)} target="_blank" rel="noopener">
            <Ic id="i-wa" />
            <span>{T("pp.waAlt")}</span>
          </a>
          <button className="linkbtn pp-card__cancel" type="button" onClick={() => setState("idle")}>
            {T("pp.back")}
          </button>
        </div>
      </div>
      <div className="pp-agent">
        <div className="pp-agent__head">
          <img src="/img/logo.webp" alt="TAM Real Estate" width="440" height="252" loading="lazy" />
          <div>
            <strong>{T("pp.managed")}</strong>
            <small>{T("ct.hoursV")}</small>
          </div>
        </div>
        <a className="pp-agent__row" href={`tel:${PHONE_TEL}`}>
          <span className="pp-agent__ic">
            <Ic id="i-phone" />
          </span>
          <span dir="ltr">{PHONE}</span>
        </a>
        <a className="pp-agent__row" href={`mailto:${EMAIL}`}>
          <span className="pp-agent__ic">
            <Ic id="i-mail" />
          </span>
          <span dir="ltr">{EMAIL}</span>
        </a>
      </div>
    </aside>
  );
}
