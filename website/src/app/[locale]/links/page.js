import { setRequestLocale } from "next-intl/server";
import { Ic } from "@/components/site/icons";
import { href } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";
import { waLink } from "@/lib/site-content";

// Our Links (/links): one page with TAM's website, contact and social accounts, for QR codes and social
// profiles ("link in bio"). Contact & Hours and Link Control (dashboard) fill it.

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { T } = await getTexts(locale);
  return pageMetadata(locale, "/links", { title: T("lk.title"), description: T("lk.lead") });
}

function LinkRow({ link, icon, cls = "", title, sub, external }) {
  return (
    <li>
      <a className="lk-row" href={link} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        <span className={`lk-ic ${cls}`}>
          <svg aria-hidden="true" focusable="false">
            <use href={`#${icon}`} />
          </svg>
        </span>
        <span className="lk-txt">
          <strong>{title}</strong>
          {sub && (
            <span>
              <bdi>{sub}</bdi>
            </span>
          )}
        </span>
        <Ic id={external ? "i-ext" : "i-arrow"} className="ic ic-dir lk-go" />
      </a>
    </li>
  );
}

export default async function LinksPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { T, site } = await getTexts(locale);
  const host = (process.env.SITE_URL || "https://tam.com.qa").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <div className="view" id="view-links">
      <section className="lk" aria-labelledby="lkTitle">
        <div className="wrap lk-wrap">
          <img className="lk-logo" src={site.logo} alt="TAM Real Estate W.L.L." width="440" height="252" />
          <p className="eyebrow">{T("lk.eyebrow")}</p>
          <h1 className="lk-title" id="lkTitle">
            {T("lk.title")}
          </h1>
          <p className="lk-lead">{T("lk.lead")}</p>

          <ul className="lk-list">
            <LinkRow link={href(locale, "home")} icon="i-home" title={T("lk.web")} sub={host} />
            <LinkRow link={href(locale, "properties")} icon="i-bldg" title={T("lk.props")} sub={T("lk.propsS")} />
            <LinkRow link={`tel:${site.phoneTel}`} icon="i-phone" title={T("lk.call")} sub={site.phone} />
            <LinkRow link={waLink(site)} icon="b-wa" cls="lk-ic--wa" title={T("lk.wa")} sub={T("lk.waS")} external />
            <LinkRow link={`mailto:${site.email}`} icon="i-mail" title={T("lk.mail")} sub={site.email} />
          </ul>

          {site.social.length > 0 && (
            <>
              <h2 className="lk-sub">{T("lk.follow")}</h2>
              <ul className="lk-list">
                {site.social.map((s) => (
                  <LinkRow key={s.name} link={s.href} icon={s.icon} cls={`soc ${s.cls}`} title={s.name} external />
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
