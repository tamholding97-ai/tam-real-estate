"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { TYPE_IC } from "@/content/site";
import { href, navOf, postHref, stripLocale } from "@/lib/paths";
import { extraLinks, linkFor } from "@/lib/site-content";
import { useTexts } from "./content";
import { useAuth } from "./auth";
import { Ic } from "./icons";

// The menu bar, its drop-down menus, the phone menu and the language switch (the draft's nav).

const SPY = { home: "home", about: "about", services: "services", contact: "contact" };

export function Header({ locale }) {
  const t = useTexts(locale);
  const { T, A, site, posts } = t;
  // Link Control's menu: each of the website's items can be renamed or turned off there
  const item = (token, key) => linkFor(site.menu, token, T(key));
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState(navOf(pathname));
  const isHome = stripLocale(pathname) === "/";

  useEffect(() => {
    setActive(navOf(pathname));
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", menuOpen);
  }, [menuOpen]);

  // Wide screens have no phone menu
  useEffect(() => {
    const onResize = () => {
      if (window.matchMedia("(min-width: 1280px)").matches) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen((o) => (o ? (document.getElementById("burger")?.focus(), false) : o));
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Home: the menu follows the section on screen
  useEffect(() => {
    if (!isHome || !("IntersectionObserver" in window)) return;
    const spy = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(SPY[e.target.id] || "")), {
      rootMargin: "-42% 0px -52% 0px",
    });
    ["home", "about", "featured", "services", "contact"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
    return () => spy.disconnect();
  }, [isHome, pathname]);

  const switchLang = (l) => {
    if (l === locale) return;
    setMenuOpen(false);
    const to = `/${l}${stripLocale(pathname) === "/" ? "" : stripLocale(pathname)}${window.location.search}${window.location.hash}`;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(to, { scroll: false });
      return;
    }
    document.documentElement.classList.add("lang-out");
    setTimeout(() => router.push(to, { scroll: false }), 300);
  };

  const navLink = (token, key, extra = {}) => {
    const on = active === token;
    const link = item(token, key);
    if (!link.show) return null;
    return (
      <a className={`nav__top${on ? " is-active" : ""}`} href={href(locale, token)} aria-current={on ? "page" : undefined} {...extra}>
        {link.label}
      </a>
    );
  };
  const first = user ? (user.name || "").trim().split(/\s+/)[0] : "";
  const acctLabel = user ? `${T("ac.account")} · ${first}` : T("ac.signin");
  const lang = site.langSwitch && (
    <div className="lang" role="group" aria-label={A("aria.lang")}>
      <button type="button" aria-pressed={locale === "en"} onClick={() => switchLang("en")}>
        EN
      </button>
      <span aria-hidden="true">|</span>
      <button type="button" aria-pressed={locale === "ar"} onClick={() => switchLang("ar")}>
        العربية
      </button>
    </div>
  );
  const typeLink = (type, icon) => (
    <a key={type} href={href(locale, "properties", { type })}>
      <Ic id={icon} />
      <span>{T(`type.${type}`)}</span>
    </a>
  );

  return (
    <>
      <header className="nav" id="nav">
        <div className="nav__inner">
          <a className="nav__logo" href={href(locale, "home")} aria-label={A("aria.home")}>
            <img className="logo-n" src={site.logo} alt="TAM Real Estate W.L.L." width="440" height="252" />
            <img className="logo-w" src={site.logoWhite} alt="" width="440" height="252" />
          </a>
          <nav className="nav__links" aria-label="Main">
            {navLink("about", "nav.about")}
            {navLink("project", "nav.project")}
            {item("properties", "nav.properties").show && (
              <div className="nav__dd">
                <a
                  className={`nav__top${active === "properties" ? " is-active" : ""}`}
                  href={href(locale, "properties")}
                  aria-current={active === "properties" ? "page" : undefined}
                  aria-haspopup="true"
                >
                  <span>{item("properties", "nav.properties").label}</span>
                  <Ic id="i-chevd" className="ic nav__chev" />
                </a>
                <div className="nav__menu">
                  <a href={href(locale, "properties")}>
                    <Ic id="i-grid" />
                    <span>{T("dd.allProps")}</span>
                  </a>
                  <a href={href(locale, "rent")}>
                    <Ic id="i-key" />
                    <span>{T("dd.rent")}</span>
                  </a>
                  <a href={href(locale, "sale")}>
                    <Ic id="i-home" />
                    <span>{T("dd.buy")}</span>
                  </a>
                  <span className="nav__menu-sep" aria-hidden="true" />
                  {site.types.map((type) => typeLink(type, TYPE_IC[type] ?? "i-bldg"))}
                </div>
              </div>
            )}
            {navLink("services", "nav.services")}
            {item("blog", "nav.blog").show && (
              <div className="nav__dd">
                <a
                  className={`nav__top${active === "blog" ? " is-active" : ""}`}
                  href={href(locale, "blog")}
                  aria-current={active === "blog" ? "page" : undefined}
                  aria-haspopup="true"
                >
                  <span>{item("blog", "nav.blog").label}</span>
                  <Ic id="i-chevd" className="ic nav__chev" />
                </a>
                <div className="nav__menu nav__menu--wide">
                  {posts.slice(0, 3).map((p) => (
                    <a key={p.slug} href={postHref(locale, p.slug)}>
                      <span className="nav__mi">
                        <small>{p.cat}</small>
                        <span dangerouslySetInnerHTML={{ __html: p.title }} />
                      </span>
                    </a>
                  ))}
                  <span className="nav__menu-sep" aria-hidden="true" />
                  <a href={href(locale, "blog")}>
                    <Ic id="i-arrow" />
                    <span>{T("dd.allPosts")}</span>
                  </a>
                </div>
              </div>
            )}
            {navLink("profile", "nav.profile")}
            {navLink("contact", "nav.contact")}
            {extraLinks(site.menu).map((x) => (
              <a key={x.href} className="nav__top" href={x.href} {...(x.tab ? { target: "_blank", rel: "noopener" } : {})}>
                {x.label}
              </a>
            ))}
          </nav>
          {lang}
          <a
            className={`nav__acct${user ? " is-in" : ""}${stripLocale(pathname) === "/account" ? " is-active" : ""}`}
            href={href(locale, "account")}
            aria-label={acctLabel}
            title={acctLabel}
          >
            {user ? <span className="nav__acct-init">{first.charAt(0).toUpperCase()}</span> : <Ic id="i-user" />}
          </a>
          <a className="btn btn--solid btn--sm nav__cta" href={href(locale, "contact")}>
            <span>{T("nav.cta")}</span>
            <Ic id="i-arrow" className="ic ic-dir" />
          </a>
          <button
            className="burger"
            id="burger"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="menu"
            aria-label={A("aria.menu")}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <i />
            <i />
          </button>
        </div>
      </header>

      <div className="menu" id="menu" aria-hidden={!menuOpen}>
        <nav className="menu__links" aria-label="Mobile">
          <a href={href(locale, "home")} style={{ "--i": 0 }}>
            {T("nav.home")}
          </a>
          {item("about", "nav.about").show && (
            <a href={href(locale, "about")} style={{ "--i": 1 }}>
              {item("about", "nav.about").label}
            </a>
          )}
          {item("project", "nav.project").show && (
            <a href={href(locale, "project")} style={{ "--i": 2 }}>
              {item("project", "nav.project").label}
            </a>
          )}
          {item("properties", "nav.properties").show && (
            <a href={href(locale, "properties")} style={{ "--i": 3 }}>
              {item("properties", "nav.properties").label}
            </a>
          )}
          <a className="menu__sub" href={href(locale, "rent")} style={{ "--i": 3 }}>
            {T("dd.rent")}
          </a>
          <a className="menu__sub" href={href(locale, "sale")} style={{ "--i": 3 }}>
            {T("dd.buy")}
          </a>
          {item("services", "nav.services").show && (
            <a href={href(locale, "services")} style={{ "--i": 3 }}>
              {item("services", "nav.services").label}
            </a>
          )}
          {item("gallery", "ft.gallery").show && (
            <a href={href(locale, "gallery")} style={{ "--i": 4 }}>
              {item("gallery", "ft.gallery").label}
            </a>
          )}
          {item("blog", "nav.blog").show && (
            <a href={href(locale, "blog")} style={{ "--i": 5 }}>
              {item("blog", "nav.blog").label}
            </a>
          )}
          {item("profile", "nav.profile").show && (
            <a href={href(locale, "profile")} style={{ "--i": 6 }}>
              {item("profile", "nav.profile").label}
            </a>
          )}
          {item("contact", "nav.contact").show && (
            <a href={href(locale, "contact")} style={{ "--i": 7 }}>
              {item("contact", "nav.contact").label}
            </a>
          )}
          <a href={href(locale, "account")} style={{ "--i": 8 }}>
            {user ? T("ac.account") : `${T("ac.signin")} / ${T("ac.signup")}`}
          </a>
        </nav>
        <div className="menu__foot">
          {lang}
          <a className="btn btn--onDark btn--sm" href={site.linksPage} target="_blank" rel="noopener">
            <Ic id="i-link" />
            <span>{T("menu.links")}</span>
          </a>
        </div>
      </div>
    </>
  );
}
