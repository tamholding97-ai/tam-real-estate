"use client";

import { useRef, useState } from "react";
import { downloadDocument } from "@/lib/account-api";
import { href } from "@/lib/paths";
import { useTexts } from "./content";
import { Ic } from "./icons";
import { PhoneField } from "./phone-field";

// A Company Profile document's form: name, email and phone (all required), then the file downloads.
// No account needed; the team gets an email (Website API).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+()\s.-]+$/;

export function DocForm({ locale, docKey }) {
  const { T, M, lang } = useTexts(locale);
  const [v, setV] = useState({ name: "", email: "", phone: "", website: "" });
  const [err, setErr] = useState({});
  const [serverErr, setServerErr] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useRef(null);

  const set = (k) => (e) => {
    setV({ ...v, [k]: e.target.value });
    if (err[k]) setErr({ ...err, [k]: "" });
  };
  const download = async () => {
    setBusy(true);
    const r = await downloadDocument(docKey, { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() }, locale);
    setBusy(false);
    if (r.ok) {
      setDone(true);
      if (window.matchMedia("(max-width: 860px)").matches) form.current?.scrollIntoView({ behavior: "smooth" });
    } else {
      setDone(false);
      setServerErr(r.message);
    }
  };
  const submit = (e) => {
    e.preventDefault();
    if (v.website) return; // a bot filled the hidden field
    const n = {};
    const name = v.name.trim();
    const email = v.email.trim();
    const phone = v.phone.trim();
    if (name.length < 2) n.name = M("errName");
    if (!email) n.email = M("errEmailReq");
    else if (!EMAIL_RE.test(email)) n.email = M("errEmail");
    if (!phone) n.phone = M("errPhoneReq");
    else if (!PHONE_RE.test(phone) || phone.replace(/\D/g, "").length < 7) n.phone = M("errPhone");
    setErr(n);
    setServerErr("");
    const first = ["name", "email", "phone"].find((k) => n[k]);
    if (first) {
      document.getElementById(`d-${first}`).focus();
      return;
    }
    download();
  };
  const input = (k, type, extra) => (
    <>
      <input
        id={`d-${k}`}
        name={k}
        type={type}
        value={v[k]}
        onChange={set(k)}
        required
        aria-describedby={`e-d${k}`}
        aria-invalid={err[k] ? "true" : undefined}
        {...extra}
      />
      <p className="err" id={`e-d${k}`}>
        {err[k]}
      </p>
    </>
  );

  return (
    <form className="doc-form" noValidate ref={form} onSubmit={submit}>
      <div className="hp" aria-hidden="true">
        <label htmlFor="d-website">Website</label>
        <input id="d-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} />
      </div>
      <div hidden={done}>
        <div className="doc-form__head">
          <h2>{T("doc.contact")}</h2>
          <span>{T("doc.required")}</span>
        </div>
        <div className="field">
          <label htmlFor="d-name">{T("doc.name")}</label>
          {input("name", "text", { autoComplete: "name", maxLength: 120 })}
        </div>
        <div className="field">
          <label htmlFor="d-email">{T("doc.email")}</label>
          {input("email", "email", { autoComplete: "email", dir: "ltr", maxLength: 160, placeholder: "name@example.com" })}
        </div>
        <div className="field">
          <label htmlFor="d-phone">{T("doc.phone")}</label>
          <PhoneField id="d-phone" lang={lang} M={M} value={v.phone} onChange={(phone) => set("phone")({ target: { value: phone } })} invalid={!!err.phone} />
          <p className="err" id="e-dphone">
            {err.phone}
          </p>
        </div>
        <button className="btn btn--solid doc-submit" type="submit" disabled={busy}>
          <Ic id="i-down" />
          <span>{T("doc.submit")}</span>
        </button>
        <p className="doc-note">{T("doc.note")}</p>
        <p className="err doc-server-err" role="alert">
          {serverErr}
        </p>
      </div>
      <div className="doc-done" hidden={!done}>
        <span className="sent__ic">
          <Ic id="i-check" />
        </span>
        <h2>{M("doneTitle", { n: v.name.trim().split(/\s+/)[0] || "" })}</h2>
        <p>{M("doneText")}</p>
        <div className="sent__actions">
          <button className="btn btn--solid" type="button" disabled={busy} onClick={download}>
            <Ic id="i-down" />
            <span>{T("doc.again")}</span>
          </button>
          <a className="btn btn--line" href={href(locale, "profile")}>
            <span>{T("doc.back")}</span>
          </a>
        </div>
      </div>
    </form>
  );
}
