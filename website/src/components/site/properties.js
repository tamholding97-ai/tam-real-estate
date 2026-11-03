"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AMEN_IC, BANNER, IMG, PRICE_STEPS, TYPE_IC } from "@/content/site";
import { href, stripLocale } from "@/lib/paths";
import { NO_FILTERS, matches, sortListings } from "@/lib/properties";
import { useTexts } from "./content";
import { Dropdown } from "./dropdown";
import { useSearchOptions } from "./home";
import { Ic } from "./icons";
import { useListings } from "./listings";
import { PropertyCard } from "./property-card";

// The properties page (all / for rent / for sale): search, filters, sorting, grid or list (the draft's
// properties view). Filters come in from the address (?loc=&type=&adv=1, from the home search and the
// menu) and travel with the Rent / Buy tabs.

const modeOfPath = (pathname) => {
  const p = stripLocale(pathname);
  return p.endsWith("/rent") ? "rent" : p.endsWith("/sale") ? "buy" : "all";
};
// amenities: the codes the search offers (the drop-down list's)
const fromQuery = (q, amenities) => ({
  ...NO_FILTERS,
  loc: q.get("loc") || "all",
  type: q.get("type") || "all",
  beds: q.get("beds") || "any",
  q: q.get("q") || "",
  amen: (q.get("amen") || "").split(",").filter((a) => amenities.includes(a)),
  excl: q.get("excl") === "1",
});
const toQuery = (P, adv) => ({
  loc: P.loc !== "all" ? P.loc : "",
  type: P.type !== "all" ? P.type : "",
  beds: P.beds !== "any" ? P.beds : "",
  q: P.q,
  amen: P.amen.join(","),
  excl: P.excl ? "1" : "",
  adv: adv ? "1" : "",
});

export function Properties({ locale }) {
  // The address's ?query needs the browser; until then the page shows with no filters
  return <PropertiesWithQuery locale={locale} />;
}

function PropertiesWithQuery({ locale }) {
  const search = useSearchParams();
  return <PropertiesView locale={locale} query={search.toString()} />;
}

export function PropertiesView({ locale, query = "" }) {
  const t = useTexts(locale);
  const { T, X, A } = t;
  const pathname = usePathname();
  const router = useRouter();
  const listings = useListings();
  const mode = modeOfPath(pathname);
  const [P, setP] = useState(() => fromQuery(new URLSearchParams(query), t.site.amenities));
  const [adv, setAdvState] = useState(() => new URLSearchParams(query).get("adv") === "1");
  const [advDone, setAdvDone] = useState(adv);
  const [sort, setSort] = useState("featured");
  const [view, setView] = useState("grid");
  const [qInput, setQInput] = useState(P.q);
  const qTimer = useRef(null);
  const advTimer = useRef(null);
  const toolbar = useRef(null);
  const opts = useSearchOptions(t, mode);

  // A new address (menu link, home search): its filters replace the current ones
  const lastQuery = useRef(query);
  useEffect(() => {
    if (query === lastQuery.current) return;
    lastQuery.current = query;
    const q = new URLSearchParams(query);
    const next = fromQuery(q, t.site.amenities);
    setP(next);
    setQInput(next.q);
    setAdv(q.get("adv") === "1");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once / when the address changes: the drop-down lists don't change while the page is open
  }, [query]);

  // Grid or list, remembered on this device
  useEffect(() => {
    try {
      if (localStorage.getItem("tam-pview") === "list") setView("list");
    } catch {}
  }, []);

  // Prices only make sense for one listing type; sorting by price too
  const lastMode = useRef(mode);
  useEffect(() => {
    if (lastMode.current === mode) return;
    lastMode.current = mode;
    setP((p) => ({ ...p, pmin: 0, pmax: 0 }));
    if (mode === "all") setSort((s) => (s.startsWith("price") ? "featured" : s));
  }, [mode]);

  function setAdv(open) {
    setAdvState(open);
    clearTimeout(advTimer.current);
    if (!open) setAdvDone(false);
    else advTimer.current = setTimeout(() => setAdvDone(true), 860);
  }
  const set = (k, v) => setP((p) => ({ ...p, [k]: v }));
  const reset = () => {
    setP({ ...NO_FILTERS });
    setQInput("");
  };
  const toToolbar = () => {
    const el = toolbar.current;
    if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 78), behavior: "smooth" });
  };

  const list = useMemo(() => sortListings(listings.filter((l) => matches(l, mode, P)), sort, mode, t.lang), [listings, P, mode, sort, t.lang]);
  const k = mode === "rent" ? "rent" : mode === "buy" ? "buy" : "all";
  const advCount = (P.beds !== "any" ? 1 : 0) + (P.pmin ? 1 : 0) + (P.pmax ? 1 : 0) + P.amen.length + (P.excl ? 1 : 0);
  const countLabel = (n) => {
    const suffix = mode === "rent" ? ` ${X("forRent")}` : mode === "buy" ? ` ${X("forBuy")}` : "";
    return n ? t.countWords(n) + suffix : X("countNone") + suffix;
  };
  const steps = PRICE_STEPS[mode] || [];
  const priceOpts = (which) =>
    [{ value: "0", text: X(which === "pmax" ? "noMinMax" : "noMin") }].concat(steps.map((v) => ({ value: String(v), text: t.money(v) })));
  const bedsOpts = ["any", "1", "2", "3", "4", "5"].map((v) => ({ value: v, text: t.bedsLabel(v) }));
  const sortOpts = ["featured", ...(mode === "all" ? [] : ["priceAsc", "priceDesc"]), "name", "units"].map((v) => ({ value: v, text: X(`sort.${v}`) }));

  // Chips for each filter that's on
  const chips = [];
  const chip = (key, val, label) => chips.push({ key, val, label });
  if (P.loc !== "all") chip("loc", "", X(`loc.${P.loc}`));
  if (P.type !== "all") chip("type", "", t.typeName(P.type));
  if (P.beds !== "any") chip("beds", "", t.bedsLabel(P.beds));
  if (P.pmin) chip("pmin", "", X("minP", { p: t.moneyShort(P.pmin) }));
  if (P.pmax) chip("pmax", "", X("maxP", { p: t.moneyShort(P.pmax) }));
  if (P.q) chip("q", "", X("search", { q: P.q }));
  if (P.excl) chip("excl", "", X("excl"));
  P.amen.forEach((a) => chip("amen", a, X(`amen.${a}`)));
  const clearChip = (c) => {
    if (c.key === "amen") set("amen", P.amen.filter((a) => a !== c.val));
    else if (c.key === "q") {
      set("q", "");
      setQInput("");
    } else set(c.key, { loc: "all", type: "all", beds: "any", pmin: 0, pmax: 0, excl: false }[c.key]);
  };

  // To the contact form with a message filled in
  const toContact = (interest, msg) => router.push(href(locale, "contact", { interest, msg }));
  const tabQuery = toQuery(P, adv);

  return (
    <div className="view" id="view-properties">
      <section className="pbanner" aria-labelledby="prTitle">
        <Banner img={IMG[BANNER[k]]} />
        {/* Its transform and opacity are set by the scroll effects (effects.js) before this hydrates */}
        <div className="wrap pbanner__inner" id="prBannerText" suppressHydrationWarning>
          <nav className="crumbs crumbs--light" aria-label="Breadcrumb">
            <a href={href(locale, "home")}>{T("nav.home")}</a>
            <span aria-hidden="true">/</span>
            <span>{X(`h.${k}`)}</span>
          </nav>
          <h1 className="pbanner__title" id="prTitle">
            {X(`h.${k}`)}
          </h1>
          <p className="pbanner__lead">{X(`l.${k}`)}</p>
        </div>
        <div className="wrap pbanner__search">
          <form
            className="psearch2"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              set("q", qInput.trim());
              toToolbar();
            }}
          >
            <div className="ptabs" role="tablist" aria-label={A("aria.purpose")}>
              {[
                ["all", "properties", "pt.allL"],
                ["rent", "rent", "pf.rent"],
                ["buy", "sale", "pf.buy"],
              ].map(([m, token, key]) => (
                <a key={m} href={href(locale, token, tabQuery)} data-keep="" role="tab" className={mode === m ? "is-on" : undefined} aria-selected={mode === m}>
                  <span>{T(key)}</span>
                </a>
              ))}
            </div>
            <div className="psearch2__bar">
              <div className="psearch2__cell psearch2__cell--q">
                <label htmlFor="pf-q">{T("pf.kw")}</label>
                <div className="psearch2__in">
                  <Ic id="i-search" />
                  <input
                    id="pf-q"
                    type="search"
                    autoComplete="off"
                    placeholder={t.P("ph.q2")}
                    value={qInput}
                    onChange={(e) => {
                      const v = e.target.value;
                      setQInput(v);
                      clearTimeout(qTimer.current);
                      qTimer.current = setTimeout(() => set("q", v.trim()), 180);
                    }}
                  />
                </div>
              </div>
              <div className="psearch2__cell">
                <label htmlFor="pf-loc-dd" id="pf-loc-lbl">
                  {T("pf.loc")}
                </label>
                <Dropdown id="pf-loc" label={T("pf.loc")} value={P.loc} options={opts.loc} onChange={(v) => set("loc", v)} />
              </div>
              <div className="psearch2__cell">
                <label htmlFor="pf-type-dd" id="pf-type-lbl">
                  {T("pf.type")}
                </label>
                <Dropdown id="pf-type" label={T("pf.type")} value={P.type} options={opts.type} onChange={(v) => set("type", v)} />
              </div>
              <button className="btn btn--solid psearch2__go" type="submit">
                <Ic id="i-search" />
                <span>{T("pf.searchShort")}</span>
              </button>
            </div>
            <div className="psearch2__more">
              <button type="button" className="pmore" aria-expanded={adv} aria-controls="pfAdv" onClick={() => setAdv(!adv)}>
                <Ic id="i-sliders" />
                <span>{T("pf.more")}</span>
                <span className="pmore__n" hidden={!advCount}>
                  {advCount}
                </span>
                <Ic id="i-chevd" className="ic pmore__chev" />
              </button>
              <div className="ptypes" role="group" aria-label={A("aria.ptype")}>
                {["all", "apartment", "villa", "compound", "commercial"].map((ty) => (
                  <button key={ty} type="button" className={P.type === ty ? "is-on" : undefined} aria-pressed={P.type === ty} onClick={() => set("type", ty)}>
                    <Ic id={TYPE_IC[ty]} />
                    <span>{T(ty === "all" ? "pt.all" : `type.${ty}`)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className={`more${adv ? " open" : ""}${adv && advDone ? " is-done" : ""}`} id="pfAdv">
              <div>
                <div className="pfilter__adv">
                  <div className="pfilter__advrow">
                    <div className="field">
                      <label htmlFor="pf-beds-dd" id="pf-beds-lbl">
                        {T("pf.beds")}
                      </label>
                      <Dropdown id="pf-beds" label={T("pf.beds")} value={P.beds} options={bedsOpts} icon="i-bed" onChange={(v) => set("beds", v)} />
                    </div>
                    <div className="field">
                      <label htmlFor="pf-pmin-dd" id="pf-pmin-lbl">
                        {T("pf.pmin")}
                      </label>
                      <Dropdown
                        id="pf-pmin"
                        label={T("pf.pmin")}
                        value={String(P.pmin)}
                        options={priceOpts("pmin")}
                        icon="i-tag"
                        disabled={mode === "all"}
                        onChange={(v) => setP((p) => ({ ...p, pmin: +v, pmax: p.pmax && +v > p.pmax ? 0 : p.pmax }))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="pf-pmax-dd" id="pf-pmax-lbl">
                        {T("pf.pmax")}
                      </label>
                      <Dropdown
                        id="pf-pmax"
                        label={T("pf.pmax")}
                        value={String(P.pmax)}
                        options={priceOpts("pmax")}
                        icon="i-tag"
                        disabled={mode === "all"}
                        onChange={(v) => setP((p) => ({ ...p, pmax: +v, pmin: p.pmin && +v && +v < p.pmin ? 0 : p.pmin }))}
                      />
                    </div>
                  </div>
                  <p className="pfilter__hint" hidden={mode !== "all"}>
                    {T("pf.priceHint")}
                  </p>
                  <fieldset className="pfa-sec">
                    <legend className="pfa-h">{T("pf.amen")}</legend>
                    <div className="atiles">
                      {t.site.amenities.map((a) => (
                        <label key={a} className="atile">
                          <input
                            type="checkbox"
                            value={a}
                            id={`am-${a}`}
                            checked={P.amen.includes(a)}
                            onChange={(e) => set("amen", e.target.checked ? [...P.amen, a] : P.amen.filter((x) => x !== a))}
                          />
                          <span className="atile__box">
                            <span className="atile__ic">
                              <Ic id={AMEN_IC[a]} />
                            </span>
                            <span className="atile__t">{X(`amen.${a}`)}</span>
                            <span className="atile__ck">
                              <Ic id="i-check" />
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="pfa-foot">
                    <label className="ptoggle">
                      <input type="checkbox" checked={P.excl} onChange={(e) => set("excl", e.target.checked)} />
                      <span className="ptoggle__ui" aria-hidden="true" />
                      <span>{T("pf.excl")}</span>
                    </label>
                    <div className="pfa-foot__acts">
                      <button type="button" className="linkbtn" onClick={reset}>
                        {T("pf.reset")}
                      </button>
                      <button type="button" className="btn btn--solid btn--sm" onClick={toToolbar}>
                        <span>{list.length ? X("showN", { n: t.countWords(list.length) }) : X("showNone")}</span>
                        <Ic id="i-arrow" className="ic ic-dir" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </section>
      <section className="props-body">
        <div className="wrap">
          <div className="ptoolbar" ref={toolbar}>
            <div className="ptoolbar__l">
              <p className="presults__count" aria-live="polite">
                {countLabel(list.length)}
              </p>
              <div className="presults__chips">
                {chips.map((c) => (
                  <button key={c.key + c.val} className="pchip" type="button" aria-label={`${X("remove")}: ${c.label}`} onClick={() => clearChip(c)}>
                    <span>{c.label}</span>
                    <Ic id="i-close" />
                  </button>
                ))}
                {chips.length > 1 && (
                  <button className="pclear" type="button" onClick={reset}>
                    {X("clear")}
                  </button>
                )}
              </div>
            </div>
            <div className="ptoolbar__r">
              <div className="psort">
                <label htmlFor="pf-sort-dd" id="pf-sort-lbl">
                  {T("pf.sort")}
                </label>
                <Dropdown id="pf-sort" label={T("pf.sort")} value={sort} options={sortOpts} onChange={setSort} />
              </div>
              <div className="pview" role="group" aria-label={A("aria.view")}>
                {[
                  ["grid", "i-grid", "aria.grid"],
                  ["list", "i-list", "aria.list"],
                ].map(([v, ic, label]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    aria-label={A(label)}
                    onClick={() => {
                      setView(v);
                      try {
                        localStorage.setItem("tam-pview", v);
                      } catch {}
                    }}
                  >
                    <Ic id={ic} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className={`pgrid${view === "list" ? " is-list" : ""}`} hidden={!list.length}>
            {list.map((l, i) => (
              <PropertyCard t={t} key={`${l.id}-${mode}`} locale={locale} l={l} i={i} mode={mode} />
            ))}
          </div>
          <div className="pempty" hidden={!!list.length}>
            <span className="pempty__ic">
              <Ic id="i-search" />
            </span>
            <h3>{T("pe.title")}</h3>
            <p>{T("pe.text")}</p>
            <div className="pempty__actions">
              <button className="btn btn--line btn--sm" type="button" onClick={reset}>
                <span>{T("pe.clear")}</span>
              </button>
              <button
                className="btn btn--solid btn--sm"
                type="button"
                onClick={() => {
                  const parts = [
                    P.type !== "all" ? t.typeName(P.type) : "",
                    mode === "rent" ? X("forRent") : mode === "buy" ? X("forBuy") : "",
                    P.loc !== "all" ? X(`loc.${P.loc}`) : "",
                    P.beds !== "any" ? t.bedsLabel(P.beds) : "",
                  ]
                    .filter(Boolean)
                    .join(", ");
                  toContact(mode === "buy" ? "buy" : "lease", X("askMsg", { s: parts }));
                }}
              >
                <span>{T("pe.ask")}</span>
                <Ic id="i-arrow" className="ic ic-dir" />
              </button>
            </div>
          </div>
          <p className="pnote">{T("pn.note")}</p>
          <div className="cta-card owners rv">
            <span className="cta-card__mark" aria-hidden="true">
              <svg viewBox="0 0 300 300">
                <path d="M36 288V108L150 22l114 86v180z" />
                <path className="t" d="M68 288V124l82-60 82 60v132H104" />
              </svg>
            </span>
            <div className="cta-card__txt">
              <h2>{T("ow.title")}</h2>
              <p>{T("ow.text")}</p>
            </div>
            <button className="btn btn--light" type="button" onClick={() => toContact("manage", X("ownerMsg"))}>
              <span>{T("ow.btn")}</span>
              <Ic id="i-arrow" className="ic ic-dir" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/** The banner photo, cross-fading when the listing type changes */
function Banner({ img }) {
  const [front, setFront] = useState(0);
  const [srcs, setSrcs] = useState([img, null]);
  const refs = [useRef(null), useRef(null)];
  useEffect(() => {
    if (srcs[front] === img) return;
    const next = front ? 0 : 1;
    setSrcs((s) => {
      const c = [...s];
      c[next] = img;
      return c;
    });
    const el = refs[next].current;
    const show = () => setFront(next);
    if (el) {
      el.onload = show;
      if (el.complete && el.naturalWidth && el.getAttribute("src") === img) requestAnimationFrame(show);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img]);
  return (
    <div className="pbanner__bg" aria-hidden="true">
      <div className="pbanner__move" id="prBannerMove" suppressHydrationWarning>
        {srcs.map((s, i) => (
          <img key={i} ref={refs[i]} className={`pbanner__img${i === front ? " is-on" : ""}`} src={s ?? undefined} alt="" decoding="async" />
        ))}
      </div>
    </div>
  );
}
