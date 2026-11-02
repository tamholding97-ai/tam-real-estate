"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { accountApi } from "@/lib/account-api";
import { href, propertyHref } from "@/lib/paths";
import { useTexts } from "./content";
import { pending, useAuth } from "./auth";
import { Ic } from "./icons";
import { useListings } from "./listings";
import { fullName } from "./property-card";

// Sign in / Create account, then My requests (brief §3: 8+ character password, consent, 8 wrong
// passwords lock sign-in for 10 minutes, "Keep me signed in" for 30 days).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+()\s.-]+$/;
const ERR = { INVALID_CREDENTIALS: "err.credentials", ACCOUNT_LOCKED: "err.locked", EMAIL_ALREADY_EXISTS: "err.exists", NETWORK_ERROR: "err.server" };

function Password({ id, autoComplete, value, onChange, describedBy, X }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} maxLength={200} value={value} onChange={onChange} aria-describedby={describedBy} />
      <button className="pw-toggle" type="button" aria-label={X(show ? "hidePw" : "showPw")} aria-pressed={show} onClick={() => setShow(!show)}>
        <Ic id="i-eye" />
      </button>
    </div>
  );
}

export function Account({ locale }) {
  const t = useTexts(locale);
  const { T, X } = t;
  const router = useRouter();
  const { user, ready, setUser } = useAuth();
  const listings = useListings();
  const [tab, setTab] = useState("in");
  const [notice, setNotice] = useState("");
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [inV, setInV] = useState({ email: "", password: "", remember: true });
  const [upV, setUpV] = useState({ name: "", email: "", phone: "", password: "", consent: false });
  const [inErr, setInErr] = useState("");
  const [upErr, setUpErr] = useState("");
  const [reqs, setReqs] = useState(null);

  // Sent here from a property's "Request a viewing" / "Send an enquiry"
  useEffect(() => {
    const p = pending.get();
    if (p) {
      const l = listings.find((x) => x.id === p.pid);
      setNotice(X(p.kind === "viewing" ? "noticeV" : "noticeE", { p: l ? fullName(t, l) : "" }));
      setTab("up");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user) return;
    setReqs(null);
    accountApi.myRequests(locale).then((r) => setReqs(r.ok ? r.data : []));
  }, [user, locale]);

  const errText = (r) => (ERR[r.code] ? X(ERR[r.code]) : r.message || X("err.server"));
  const afterAuth = (member) => {
    setUser(member);
    const p = pending.get();
    if (p) {
      pending.set(null);
      router.push(propertyHref(locale, p.pid, { req: p.kind }));
    }
  };
  const showTab = (w) => {
    setTab(w);
    setInErr("");
    setUpErr("");
  };

  const signIn = async (e) => {
    e.preventDefault();
    setInErr("");
    const email = inV.email.trim();
    if (!EMAIL_RE.test(email)) {
      setInErr(X("err.email"));
      document.getElementById("in-email").focus();
      return;
    }
    if (!inV.password) {
      setInErr(X("err.pwReq"));
      document.getElementById("in-pass").focus();
      return;
    }
    setBusy(true);
    const r = await accountApi.login({ email, password: inV.password, remember: inV.remember }, locale);
    setBusy(false);
    if (r.ok) {
      setInV({ ...inV, password: "" });
      afterAuth(r.data.member);
    } else setInErr(errText(r));
  };

  const signUp = async (e) => {
    e.preventDefault();
    setUpErr("");
    const v = { name: upV.name.trim(), email: upV.email.trim(), phone: upV.phone.trim(), password: upV.password };
    const stop = (k, id) => {
      setUpErr(X(`err.${k}`));
      document.getElementById(id).focus();
    };
    if (v.name.length < 2) return stop("name", "up-name");
    if (!EMAIL_RE.test(v.email)) return stop("email", "up-email");
    if (!PHONE_RE.test(v.phone) || v.phone.replace(/\D/g, "").length < 7) return stop("phone", "up-phone");
    if (v.password.length < 8) return stop("password", "up-pass");
    if (!upV.consent) return stop("consent", "up-consent");
    setBusy(true);
    const r = await accountApi.register({ ...v, consent: true, remember: true }, locale);
    setBusy(false);
    if (r.ok) {
      setUpV({ ...upV, password: "" });
      afterAuth(r.data.member);
    } else setUpErr(errText(r));
  };

  const signOut = async () => {
    await accountApi.logout(locale);
    setUser(null);
    setTab("in");
  };

  const signed = !!user;
  return (
    <div className="view" id="view-account">
      <section className="acct" aria-labelledby="acctHeading">
        <div className="acct__panel">
          <div className="acct__box" hidden={signed || !ready}>
            <p className="acct__notice" hidden={!notice}>
              <Ic id="i-lock" />
              <span>{notice}</span>
            </p>
            <div className="acct__tabs" role="tablist" aria-label="Account">
              <button type="button" role="tab" id="tab-in" aria-selected={tab === "in"} aria-controls="formIn" onClick={() => showTab("in")}>
                {T("ac.signin")}
              </button>
              <button type="button" role="tab" id="tab-up" aria-selected={tab === "up"} aria-controls="formUp" onClick={() => showTab("up")}>
                {T("ac.signup")}
              </button>
            </div>
            <form className="acct__form" id="formIn" role="tabpanel" aria-labelledby="tab-in" hidden={tab !== "in"} noValidate onSubmit={signIn}>
              <h1 className="acct__title" id="acctHeading">
                {T("ac.welcome")}
              </h1>
              <p className="acct__sub">{T("ac.inSub")}</p>
              <div className="field">
                <label htmlFor="in-email">{T("doc.email")}</label>
                <input
                  id="in-email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  maxLength={160}
                  placeholder="name@example.com"
                  value={inV.email}
                  onChange={(e) => setInV({ ...inV, email: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="in-pass">{T("ac.password")}</label>
                <Password id="in-pass" autoComplete="current-password" value={inV.password} onChange={(e) => setInV({ ...inV, password: e.target.value })} X={X} />
              </div>
              <div className="acct__row">
                <label className="acct__check">
                  <input type="checkbox" checked={inV.remember} onChange={(e) => setInV({ ...inV, remember: e.target.checked })} />
                  <span>{T("ac.remember")}</span>
                </label>
                <button type="button" className="linkbtn" onClick={() => setForgot(!forgot)}>
                  {T("ac.forgot")}
                </button>
              </div>
              <p className="acct__help" hidden={!forgot}>
                {T("ac.forgotHelp")}
              </p>
              <button className="btn btn--solid acct__submit" type="submit" disabled={busy}>
                <span>{T("ac.signin")}</span>
              </button>
              <p className="err acct__err" role="alert">
                {inErr}
              </p>
              <p className="acct__switch">
                <span>{T("ac.noAcct")}</span>{" "}
                <button type="button" className="linkbtn" onClick={() => showTab("up")}>
                  {T("ac.signup")}
                </button>
              </p>
            </form>
            <form className="acct__form" id="formUp" role="tabpanel" aria-labelledby="tab-up" hidden={tab !== "up"} noValidate onSubmit={signUp}>
              <h1 className="acct__title">{T("ac.create")}</h1>
              <p className="acct__sub">{T("ac.upSub")}</p>
              <div className="field">
                <label htmlFor="up-name">{T("doc.name")}</label>
                <input id="up-name" type="text" autoComplete="name" maxLength={120} value={upV.name} onChange={(e) => setUpV({ ...upV, name: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="up-email">{T("doc.email")}</label>
                <input
                  id="up-email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  maxLength={160}
                  placeholder="name@example.com"
                  value={upV.email}
                  onChange={(e) => setUpV({ ...upV, email: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="up-phone">{T("doc.phone")}</label>
                <input
                  id="up-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  maxLength={30}
                  placeholder="+974 5555 5555"
                  value={upV.phone}
                  onChange={(e) => setUpV({ ...upV, phone: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="up-pass">{T("ac.password")}</label>
                <Password
                  id="up-pass"
                  autoComplete="new-password"
                  value={upV.password}
                  onChange={(e) => setUpV({ ...upV, password: e.target.value })}
                  describedBy="up-hint"
                  X={X}
                />
                <p className="acct__hint" id="up-hint">
                  {T("ac.pwHint")}
                </p>
              </div>
              <label className="acct__check acct__consent">
                <input type="checkbox" id="up-consent" checked={upV.consent} onChange={(e) => setUpV({ ...upV, consent: e.target.checked })} />
                <span>{T("ac.consent")}</span>
              </label>
              <button className="btn btn--solid acct__submit" type="submit" disabled={busy}>
                <span>{T("ac.signup")}</span>
              </button>
              <p className="err acct__err" role="alert">
                {upErr}
              </p>
              <p className="acct__switch">
                <span>{T("ac.haveAcct")}</span>{" "}
                <button type="button" className="linkbtn" onClick={() => showTab("in")}>
                  {T("ac.signin")}
                </button>
              </p>
            </form>
          </div>
          <div className="acct__box" hidden={!signed}>
            <div className="acct__me-head">
              <span className="acct__avatar">{(user?.name || "?").trim().charAt(0).toUpperCase()}</span>
              <div>
                <h1 className="acct__title">{user?.name}</h1>
                <p className="acct__sub">
                  {user?.email}
                  {user?.phone && (
                    <>
                      <br />
                      <span dir="ltr">{user.phone}</span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <h2 className="acct__h2">{T("ac.myReq")}</h2>
            <ul className="acct__reqs">
              {(reqs ?? []).map((it) => (
                <li key={it.id}>
                  <span className="k">{X(`kind.${it.kind === "viewing" ? "viewing" : "enquiry"}`)}</span>
                  <strong>{it.propertyName}</strong>
                  <small>
                    {X("sent", { d: it.createdAt.slice(0, 10) })}
                    {it.preferredDate ? ` · ${X("pref", { d: it.preferredDate })}` : ""}
                  </small>
                </li>
              ))}
            </ul>
            <p className="acct__empty" hidden={!reqs || reqs.length > 0}>
              {T("ac.noReq")}
            </p>
            <div className="acct__actions">
              <a className="btn btn--solid" href={href(locale, "properties")}>
                <span>{T("ph.cta")}</span>
                <Ic id="i-arrow" className="ic ic-dir" />
              </a>
              <button className="btn btn--line" type="button" onClick={signOut}>
                <Ic id="i-logout" />
                <span>{T("ac.signout")}</span>
              </button>
            </div>
          </div>
        </div>
        <div className="acct__visual" aria-hidden="true">
          <img src="/img/crystal.webp" alt="" width="1152" height="768" />
          <div className="acct__overlay" />
          <div className="acct__vtext">
            <img className="acct__logo" src="/img/logo-white.webp" alt="" width="440" height="252" />
            <h2>{T("ac.vTitle")}</h2>
            <ul className="acct__benefits">
              {["ac.b1", "ac.b2", "ac.b3"].map((k) => (
                <li key={k}>
                  <span>
                    <Ic id="i-check" />
                  </span>
                  <span>{T(k)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
