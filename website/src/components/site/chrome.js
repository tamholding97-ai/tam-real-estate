import { href } from "@/lib/paths";
import { getTexts } from "@/lib/content";
import { extraLinks, isOwnLinksPage, linkFor } from "@/lib/site-content";
import { Ic } from "./icons";

// The parts around every page: the moving background, the scroll bar, the first-visit loader, the
// curtain between pages and the footer. The movement itself is in effects.js.

export function Backdrop() {
  return (
    <>
      <div className="bg" aria-hidden="true">
        <div className="bg__move" id="bgMove">
          <div className="bg__photo" />
        </div>
        <div className="bg__fx" />
      </div>
      <div className="progress" id="progress" aria-hidden="true" />
    </>
  );
}

export async function Loader({ locale }) {
  const { T, site } = await getTexts(locale);
  return (
    <>
      <div className="loader" id="loader" aria-hidden="true">
        <div className="loader__layer loader__layer--b" />
        <div className="loader__layer loader__layer--a">
          <span className="loader__glow" />
          <div className="loader__center">
            <span className="loader__mask">
              <img className="loader__logo" src={site.logo} alt="" width="440" height="252" />
            </span>
            <div className="loader__track">
              <div className="loader__line">
                <i id="ldLine" />
              </div>
              <div className="loader__meta">
                <span>{T("ld.name")}</span>
                <span className="loader__pct" id="ldPct" dir="ltr">
                  00
                </span>
              </div>
            </div>
          </div>
          <p className="loader__foot">
            <span>{T("ld.place")}</span>
            <span>{T("hero.eyebrow")}</span>
          </p>
        </div>
      </div>
      <div className="curtain" id="curtain" aria-hidden="true">
        <img src={site.logo} alt="" width="440" height="252" />
      </div>
    </>
  );
}

export async function Footer({ locale }) {
  const { T, site } = await getTexts(locale);
  // Our Links: this website's own page opens here, in the visitor's language; any other address in a new tab
  const ownLinks = isOwnLinksPage(site.linksPage);
  const quick = [
    ["home", "nav.home"],
    ["about", "nav.about"],
    ["project", "nav.project"],
    ["properties", "nav.properties"],
    ["rent", "dd.rent"],
    ["sale", "dd.buy"],
    ["services", "nav.services"],
    ["gallery", "ft.gallery"],
    ["blog", "nav.blog"],
    ["profile", "nav.profile"],
    ["contact", "nav.contact"],
  ];
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__top">
          <div className="footer__brand">
            <img src={site.logoWhite} alt="TAM Real Estate W.L.L." width="440" height="252" loading="lazy" />
            <p>{T("ft.tagline")}</p>
            <a className="made" href="https://sayndtech.com" target="_blank" rel="noopener">
              <span className="made__txt">
                <span className="made__by">{T("ft.made")}</span>
                <strong className="made__name">sayndtech</strong>
              </span>
              <span className="made__sep" aria-hidden="true" />
              <img src="/img/saynd.webp" alt="SAYND — Own the Edge" width="560" height="194" loading="lazy" />
              <Ic id="i-ext" className="ic ic-dir made__go" />
            </a>
          </div>
          <div>
            <h4>{T("ft.quick")}</h4>
            <ul className="flinks">
              {/* Link Control's footer links: the website's own (renamed or hidden there), then any others */}
              {quick.map(([token, key]) => {
                const link = linkFor(site.footer, token, T(key));
                return (
                  link.show && (
                    <li key={token}>
                      <a href={href(locale, token)}>{link.label}</a>
                    </li>
                  )
                );
              })}
              {extraLinks(site.footer).map((x) => (
                <li key={x.href}>
                  <a href={x.href} {...(x.tab ? { target: "_blank", rel: "noopener" } : {})}>
                    {x.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>{T("ft.contact")}</h4>
            <ul className="fcontact">
              <li>
                <Ic id="i-phone" />
                <a href={`tel:${site.phoneTel}`} dir="ltr">
                  {site.phone}
                </a>
              </li>
              <li>
                <Ic id="i-mail" />
                <a href={`mailto:${site.email}`} dir="ltr">
                  {site.email}
                </a>
              </li>
              <li>
                <Ic id="i-pin" />
                <span>{T("ct.officeV")}</span>
              </li>
              <li>
                <Ic id="i-clock" />
                <span>{T("ct.hoursV")}</span>
              </li>
            </ul>
          </div>
          <div className="ffollow">
            <h4>{T("ft.follow")}</h4>
            <ul className="socials">
              {site.social.map((s) => (
                <li key={s.name}>
                  <a href={s.href} target="_blank" rel="noopener">
                    <span className={`soc ${s.cls}`}>
                      <svg aria-hidden="true" focusable="false">
                        <use href={`#${s.icon}`} />
                      </svg>
                    </span>
                    <span>{s.name}</span>
                  </a>
                </li>
              ))}
            </ul>
            <a className="btn btn--light btn--sm links-all" href={ownLinks ? href(locale, "links") : site.linksPage} {...(ownLinks ? {} : { target: "_blank", rel: "noopener" })}>
              <Ic id="i-link" />
              <span>{T("ft.links")}</span>
              <Ic id="i-ext" className="ic ic-dir" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** The call-to-action band at the end of several pages */
export async function CtaStrip({ locale, id }) {
  const { T } = await getTexts(locale);
  return (
    <section className="cta-strip" aria-labelledby={id}>
      <div className="wrap">
        <div className="cta-card rv">
          <HouseMark className="cta-card__mark" />
          <div className="cta-card__txt">
            <h2 id={id}>{T("cta.title")}</h2>
            <p>{T("cta.text")}</p>
          </div>
          <a className="btn btn--light" href={href(locale, "contact")}>
            <span>{T("cta.btn")}</span>
            <Ic id="i-arrow" className="ic ic-dir" />
          </a>
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  ["i-bed", "f.beds"],
  ["i-design", "f.design"],
  ["i-amen", "f.amen"],
  ["i-gym", "f.gym"],
  ["i-park", "f.park"],
  ["i-shield", "f.sec"],
];

/** Al Wukair Walk's six highlights (home and Our Project) */
export function FeatureList({ T, className = "features rv" }) {
  return (
    <ul className={className}>
      {FEATURES.map(([ic, k]) => (
        <li key={k}>
          <Ic id={ic} />
          <span>{T(k)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The house shape from the logo */
export function HouseMark({ className }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 300 300">
        <path d="M36 288V108L150 22l114 86v180z" />
        <path className="t" d="M68 288V124l82-60 82 60v132H104" />
      </svg>
    </span>
  );
}

/** "Home / <page>" above a page's title */
export async function Crumbs({ locale, children, light, rv = true }) {
  const { T } = await getTexts(locale);
  return (
    <nav className={`crumbs${light ? " crumbs--light" : ""}${rv ? " rv" : ""}`} aria-label="Breadcrumb">
      <a href={href(locale, "home")}>{T("nav.home")}</a>
      {children}
    </nav>
  );
}
