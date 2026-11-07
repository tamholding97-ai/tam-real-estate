"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TYPE_IC } from "@/content/site";
import { waLink } from "@/lib/site-content";
import { PhoneField } from "./phone-field";
import { href } from "@/lib/paths";
import { countFor } from "@/lib/properties";
import { useTexts } from "./content";
import { Dropdown } from "./dropdown";
import { Ic } from "./icons";
import { useListings } from "./listings";

// The home page's interactive parts: About's "Learn more", the property search box and the contact
// form.

const scrollToEl = (el) => window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 78), behavior: "smooth" });

export function AboutMore({ locale }) {
  const { T, site } = useTexts(locale);
  const [open, setOpen] = useState(false);
  // The first paragraph always shows; the others open with "Learn More" (no button when there are none)
  const [first, ...more] = site.aboutParagraphs ?? [T("about.p1"), T("about.p2")];
  return (
    <>
      <div className="prose rv">
        <p>{first}</p>
        {more.length > 0 && (
          <div className={`more${open ? " open" : ""}`} id="aboutMore">
            <div>
              {more.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
            </div>
          </div>
        )}
      </div>
      {more.length > 0 && (
        <button
          className="btn btn--line rv"
          type="button"
          aria-expanded={open}
          aria-controls="aboutMore"
          onClick={() => {
            setOpen(!open);
            if (open) scrollToEl(document.getElementById("about"));
          }}
        >
          <span>{T(open ? "about.less" : "about.more")}</span>
          <Ic id="i-arrow" className="ic ic-dir" />
        </button>
      )}
    </>
  );
}

/** Location and property-type options, with how many listings each has */
export function useSearchOptions(t, mode) {
  const listings = useListings();
  const loc = [{ value: "all", text: t.X("locAll"), ic: "i-pin", n: countFor(listings, mode, "loc", "all") }].concat(
    t.site.locations.map((k) => ({ value: k, text: t.X(`loc.${k}`), ic: "i-pin", n: countFor(listings, mode, "loc", k) })),
  );
  const type = [{ value: "all", text: t.X("typeAll"), ic: TYPE_IC.all, n: countFor(listings, mode, "type", "all") }].concat(
    t.site.types.map((k) => ({ value: k, text: t.typeName(k), ic: TYPE_IC[k] ?? "i-bldg", n: countFor(listings, mode, "type", k) })),
  );
  return { loc, type };
}

export function HomeSearch({ locale }) {
  const t = useTexts(locale);
  const { T, A } = t;
  const router = useRouter();
  const [purpose, setPurpose] = useState("rent");
  const [loc, setLoc] = useState("all");
  const [type, setType] = useState("all");
  const opts = useSearchOptions(t, purpose);
  const go = (query) => router.push(href(locale, purpose === "buy" ? "sale" : "rent", query));

  return (
    <form
      className="psearch rv"
      style={{ "--d": ".1s" }}
      onSubmit={(e) => {
        e.preventDefault();
        go({ loc: loc !== "all" ? loc : "", type: type !== "all" ? type : "" });
      }}
    >
      <p className="psearch__title">{T("ph.explore")}</p>
      <div className="seg" role="radiogroup" aria-label={A("aria.purpose")}>
        <label className="seg__opt">
          <input type="radio" name="hs-purpose" value="rent" checked={purpose === "rent"} onChange={() => setPurpose("rent")} />
          <span>{T("pf.rent")}</span>
        </label>
        <label className="seg__opt">
          <input type="radio" name="hs-purpose" value="buy" checked={purpose === "buy"} onChange={() => setPurpose("buy")} />
          <span>{T("pf.buy")}</span>
        </label>
      </div>
      <div className="psearch__row">
        <div className="field">
          <label htmlFor="hs-loc-dd" id="hs-loc-lbl">
            {T("pf.loc")}
          </label>
          <Dropdown id="hs-loc" label={T("pf.loc")} value={loc} options={opts.loc} onChange={setLoc} />
        </div>
        <div className="field">
          <label htmlFor="hs-type-dd" id="hs-type-lbl">
            {T("pf.type")}
          </label>
          <Dropdown id="hs-type" label={T("pf.type")} value={type} options={opts.type} onChange={setType} />
        </div>
      </div>
      <button className="btn btn--solid psearch__go" type="submit">
        <Ic id="i-search" />
        <span>{T("pf.search")}</span>
      </button>
      <div className="psearch__quick">
        {[
          ["apartment", "i-bldg", "q.apartments"],
          ["villa", "i-home", "q.villas"],
          ["compound", "i-amen", "q.compounds"],
        ].map(([v, ic, k]) => (
          <button key={v} type="button" onClick={() => go({ loc: loc !== "all" ? loc : "", type: v })}>
            <Ic id={ic} />
            <span>{T(k)}</span>
          </button>
        ))}
        <button type="button" onClick={() => go({ loc: loc !== "all" ? loc : "", type: type !== "all" ? type : "", adv: "1" })}>
          <Ic id="i-sliders" />
          <span>{T("q.advanced")}</span>
        </button>
      </div>
    </form>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Contact form: nothing is saved; it prepares the message for WhatsApp or email (brief §3). Other
 * pages fill it in with ?interest=…&msg=… (the properties page's "Tell us what you need").
 */
export function ContactForm({ locale }) {
  const t = useTexts(locale);
  const { T, M, P } = t;
  const [v, setV] = useState({ name: "", phone: "", email: "", interest: "invest", message: "" });
  const [err, setErr] = useState({});
  const [sent, setSent] = useState(false);
  const [copyLabel, setCopyLabel] = useState(null);
  const form = useRef(null);
  const msgRef = useRef(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const interest = q.get("interest");
    const msg = q.get("msg");
    if (interest || msg) {
      setV((x) => ({ ...x, interest: t.site.interests.includes(interest) ? interest : x.interest, message: msg ?? x.message }));
      history.replaceState(null, "", window.location.pathname + window.location.hash);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once / when the address changes: the drop-down lists don't change while the page is open
  }, []);

  const set = (k) => (e) => {
    setV({ ...v, [k]: e.target.value });
    if (err[k]) setErr({ ...err, [k]: "" });
  };
  const text = [
    M("greet"),
    "",
    `${M("lName")}: ${v.name.trim()}`,
    ...(v.phone.trim() ? [`${M("lPhone")}: ${v.phone.trim()}`] : []),
    ...(v.email.trim() ? [`${M("lEmail")}: ${v.email.trim()}`] : []),
    `${M("lInterest")}: ${T(`int.${v.interest}`)}`,
    "",
    `${M("lMsg")}:`,
    v.message.trim(),
  ].join("\n");

  const submit = (e) => {
    e.preventDefault();
    const n = {};
    const name = v.name.trim();
    const phone = v.phone.trim();
    const email = v.email.trim();
    if (name.length < 2) n.name = M("errName");
    if (!phone && !email) n.phone = M("errContact");
    if (phone && phone.replace(/\D/g, "").length < 7) n.phone = M("errPhone");
    if (email && !EMAIL_RE.test(email)) n.email = M("errEmail");
    if (v.message.trim().length < 3) n.message = M("errMsg");
    setErr(n);
    const first = ["name", "phone", "email", "message"].find((k) => n[k]);
    if (first) {
      const el = document.getElementById(first === "message" ? "f-msg" : `f-${first}`);
      el.focus({ preventScroll: true });
      scrollToEl(el);
      return;
    }
    setSent(true);
    requestAnimationFrame(() => {
      document.getElementById("sendWa")?.focus({ preventScroll: true });
      scrollToEl(form.current);
    });
  };
  const field = (k, id, type, extra) => (
    <>
      <input id={id} name={k} type={type} value={v[k]} onChange={set(k)} aria-describedby={`e-${k}`} aria-invalid={err[k] ? "true" : undefined} {...extra} />
      <p className="err" id={`e-${k}`}>
        {err[k]}
      </p>
    </>
  );

  return (
    <form className="cform pane rv" id="cform" noValidate style={{ "--d": ".1s" }} ref={form} onSubmit={submit}>
      <div hidden={sent}>
        <h3>{T("fm.title")}</h3>
        <div className="row2">
          <div className="field">
            <label htmlFor="f-name">{T("fm.name")}</label>
            {field("name", "f-name", "text", { autoComplete: "name", placeholder: P("ph.name") })}
          </div>
          <div className="field">
            <label htmlFor="f-phone">{T("fm.phone")}</label>
            <PhoneField id="f-phone" lang={t.lang} M={M} value={v.phone} onChange={(phone) => set("phone")({ target: { value: phone } })} invalid={!!err.phone} />
            <p className="err" id="e-phone">
              {err.phone}
            </p>
          </div>
        </div>
        <div className="field">
          <label htmlFor="f-email">{T("fm.email")}</label>
          {field("email", "f-email", "email", { autoComplete: "email", dir: "ltr", placeholder: "name@example.com" })}
        </div>
        <fieldset className="field">
          <legend>{T("fm.interest")}</legend>
          <div className="chips">
            {t.site.interests.map((k) => (
              <label key={k} className="chip">
                <input type="radio" name="interest" value={k} checked={v.interest === k} onChange={() => setV({ ...v, interest: k })} />
                <span>{T(`int.${k}`)}</span>
              </label>
            ))}
          </div>
          <p className="err" />
        </fieldset>
        <div className="field">
          <label htmlFor="f-msg">{T("fm.msg")}</label>
          <textarea
            id="f-msg"
            name="message"
            rows={5}
            ref={msgRef}
            value={v.message}
            onChange={set("message")}
            placeholder={P("ph.msg")}
            aria-describedby="e-message"
            aria-invalid={err.message ? "true" : undefined}
          />
          <p className="err" id="e-message">
            {err.message}
          </p>
        </div>
        <div className="cform__foot">
          <button className="btn btn--solid" type="submit">
            <span>{T("fm.submit")}</span>
            <Ic id="i-arrow" className="ic ic-dir" />
          </button>
          <p className="cform__note">{T("fm.note")}</p>
        </div>
      </div>
      <div className="sent" hidden={!sent}>
        <span className="sent__ic">
          <Ic id="i-check" />
        </span>
        <h3>{T("sent.title")}</h3>
        <p>{T("sent.text")}</p>
        <pre className="sent__msg" dir="auto">
          {text}
        </pre>
        <div className="sent__actions">
          <a className="btn btn--solid" id="sendWa" href={waLink(t.site, text)} target="_blank" rel="noopener">
            <Ic id="i-wa" />
            <span>{T("sent.wa")}</span>
          </a>
          <a className="btn btn--line" href={`mailto:${t.site.email}?subject=${encodeURIComponent(`${M("subject")} – ${v.name.trim()}`)}&body=${encodeURIComponent(text)}`}>
            <Ic id="i-mail" />
            <span>{T("sent.mail")}</span>
          </a>
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => {
              const done = () => {
                setCopyLabel(M("copied"));
                setTimeout(() => setCopyLabel(null), 1700);
              };
              const fail = () => {
                const r = document.createRange();
                r.selectNodeContents(document.querySelector(".sent__msg"));
                const s = window.getSelection();
                s.removeAllRanges();
                s.addRange(r);
              };
              try {
                navigator.clipboard.writeText(text).then(done, fail);
              } catch {
                fail();
              }
            }}
          >
            <Ic id="i-copy" />
            <span>{copyLabel ?? T("sent.copy")}</span>
          </button>
        </div>
        <button
          className="linkbtn"
          type="button"
          onClick={() => {
            setSent(false);
            requestAnimationFrame(() => document.getElementById("f-name")?.focus({ preventScroll: true }));
          }}
        >
          {T("sent.edit")}
        </button>
      </div>
    </form>
  );
}
