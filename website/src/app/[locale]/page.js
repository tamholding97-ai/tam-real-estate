import { setRequestLocale } from "next-intl/server";
import { CtaStrip, FeatureList } from "@/components/site/chrome";
import { AboutMore, ContactForm, HomeSearch } from "@/components/site/home";
import { Ic } from "@/components/site/icons";
import { href } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return pageMetadata(locale, "/", { description: (await getTexts(locale)).T("hero.lead") });
}

/** The hero title's words, each in its own span so they rise one after another (the draft's split) */
function splitWords(html) {
  let i = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) =>
      part.startsWith("<")
        ? part
        : part
            .split(/(\s+)/)
            .map((w) => (!w ? "" : /^\s+$/.test(w) ? " " : `<span class="w"><span style="--i:${i++}">${w}</span></span>`))
            .join(""),
    )
    .join("");
}

const SERVICES = [
  ["s1", "i-mega"],
  ["s2", "i-key"],
  ["s3", "i-bldg"],
  ["s4", "i-chart"],
];

export default async function HomePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { T, A, ALT, site } = await getTexts(locale);
  // The dashboard's values, numbers and services, or the built-in ones
  const values = site.values ?? ["v1", "v2", "v3"].map((k, i) => ({ icon: ["bond", "gem", "grow"][i], title: T(`${k}.t`), text: T(`${k}.d`) }));
  const stats = site.stats ?? [
    { prefix: "", value: 500, label: T("stat.props") },
    { prefix: "+", value: 2000, label: T("stat.clients") },
    { prefix: "", value: 15, label: T("stat.years") },
  ];
  const services = site.services ?? SERVICES.map(([k]) => ({ title: T(`${k}.t`), text: T(`${k}.d`), tags: [] }));
  const partnerNames = site.partners.length ? site.partners.map((p) => p.name?.[locale] || p.name?.en).filter(Boolean) : [T("pt.cleany"), T("pt.saynd")];

  return (
    <div className="view" id="view-home">
      <section className="hero" id="home" aria-labelledby="heroTitle">
        <div className="hero__media">
          <div className="hero__img" id="heroImg">
            <img src="/img/hero.webp" alt={ALT("alt.hero")} width="2528" height="1686" decoding="async" fetchPriority="high" />
          </div>
          <div className="hero__shade" aria-hidden="true" />
        </div>
        <div className="wrap hero__grid" id="heroGrid">
          <div className="hero__copy">
            <p className="eyebrow" data-in="" style={{ "--d": ".35s" }}>
              {T("hero.eyebrow")}
            </p>
            <h1 className="hero__title is-split" id="heroTitle" dangerouslySetInnerHTML={{ __html: splitWords(T("hero.title")) }} />
            <p className="hero__lead" data-in="" style={{ "--d": ".8s" }}>
              {T("hero.lead")}
            </p>
            <div className="hero__ctas" data-in="" style={{ "--d": ".95s" }}>
              <a className="btn btn--light" href={href(locale, "project")}>
                <span>{T("hero.cta")}</span>
                <Ic id="i-arrow" className="ic ic-dir" />
              </a>
              <a className="btn btn--glass" href={href(locale, "profile")}>
                <Ic id="i-doc" />
                <span>{T("hero.cta2")}</span>
              </a>
            </div>
          </div>
          <a className="profile" href={href(locale, "profile")} data-in="" style={{ "--d": "1.2s" }}>
            <p className="profile__label">{T("profile.label")}</p>
            <p className="profile__city">
              <span>{T("profile.city")}</span>
              <small>{T("profile.country")}</small>
            </p>
            <ol className="pillars">
              <li>
                <span className="n">01</span>
                <span>{T("p.invest")}</span>
              </li>
              <li>
                <span className="n">02</span>
                <span>{T("p.live")}</span>
              </li>
              <li>
                <span className="n">03</span>
                <span>{T("p.grow")}</span>
              </li>
            </ol>
            <span className="profile__dl">
              <span>{T("profile.dl")}</span>
              <Ic id="i-down" />
            </span>
          </a>
        </div>
        <a className="scroll-cue" href={href(locale, "about")} data-in="" style={{ "--d": "1.4s" }}>
          <span>{T("hero.scroll")}</span>
          <i />
        </a>
      </section>

      <section className="about" id="about" aria-labelledby="aboutTitle">
        <div className="about__split">
          <div className="about__media rv-clip">
            <img src={site.aboutImg} alt={ALT("alt.about")} width="1600" height="800" decoding="async" loading="lazy" />
            <div className="est-badge">
              <svg className="est-badge__mark" viewBox="0 0 300 300" aria-hidden="true">
                <path d="M36 288V108L150 22l114 86v180z" />
                <path className="t" d="M68 288V124l82-60 82 60v132H104" />
              </svg>
              <div className="est-badge__txt">
                <span className="est__k">{T("est.k")}</span>
                <span className="est__y">{site.year}</span>
                <span className="est__p">{T("est.place")}</span>
              </div>
            </div>
          </div>
          <div className="about__content">
            <p className="eyebrow rv">{T("about.eyebrow")}</p>
            <h2 className="rv" id="aboutTitle">
              {T("about.title")}
            </h2>
            <p className="motto rv">{T("about.motto")}</p>
            <AboutMore locale={locale} />
          </div>
        </div>
        <div className="wrap">
          <ul className="values">
            {values.map((v, i) => (
              <li key={i} className="value rv" style={i ? { "--d": `${i * 0.1}s` } : undefined}>
                <span className="value__ic">
                  <Ic id={`i-${v.icon}`} />
                </span>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="props-home" id="properties-home" aria-labelledby="phTitle">
        <div className="props-home__bg" aria-hidden="true">
          <img src="/img/living.webp" alt="" width="1920" height="1080" decoding="async" loading="lazy" />
        </div>
        <div className="wrap props-home__grid">
          <div className="props-home__copy">
            <p className="eyebrow rv">{T("ph.eyebrow")}</p>
            <h2 className="rv" id="phTitle">
              {T("ph.title")}
            </h2>
            <p className="props-home__lead rv">{T("ph.lead")}</p>
            <a className="btn btn--light rv" href={href(locale, "properties")}>
              <span>{T("ph.cta")}</span>
              <Ic id="i-arrow" className="ic ic-dir" />
            </a>
          </div>
          <HomeSearch locale={locale} />
        </div>
      </section>

      <section className="featured" id="featured" aria-labelledby="featTitle">
        <div className="feat__split">
          <div className="feat__content">
            <p className="eyebrow rv">{T("feat.eyebrow")}</p>
            <h2 className="rv" id="featTitle">
              {T("feat.title")}
            </h2>
            <p className="tagline rv">{T("feat.tagline")}</p>
            <p className="rv">{T("feat.p")}</p>
            <FeatureList T={T} />
            <a className="btn btn--solid rv" href={href(locale, "project")}>
              <span>{T("feat.cta")}</span>
              <Ic id="i-arrow" className="ic ic-dir" />
            </a>
          </div>
          <div className="feat__media rv-clip">
            <img src="/img/promenade.webp" alt={ALT("alt.promenade")} width="1400" height="788" decoding="async" loading="lazy" />
            <span className="fm-tag">
              <Ic id="i-pin" />
              <span>{T("feat.tag")}</span>
            </span>
          </div>
        </div>
      </section>

      <section className="band stats" id="stats" aria-label={A("aria.stats")}>
        <div className="stats__fx" aria-hidden="true">
          <span className="stats__lines" />
          <span className="orb orb--a" />
          <span className="orb orb--b" />
          <span className="stats__beam" />
          <svg className="stats__sky" id="statsSky" viewBox="0 0 1600 200" preserveAspectRatio="none">
            <path d="M0 200L0 76L54 76L56 120L74 120L74 108L93 108L93 120L112 120L120 128L190 128L192 156L251 156L258 61L279 61L279 49L300 49L300 61L321 61L322 80L340 80L343 59L346 80L365 80L373 81L385 81L388 58L391 81L403 81L409 200L409 117L418 117L418 105L427 105L427 117L436 117L442 65L464 65L467 49L470 65L493 65L497 112L520 112L523 95L526 112L549 112L549 200L549 87L606 87L608 153L630 153L633 130L636 153L658 153L658 122L675 122L675 110L692 110L692 122L709 122L713 200L713 77L742 77L745 61L748 77L778 77L781 92L794 92L794 80L808 80L808 92L822 92L829 119L863 119L866 65L902 65L903 128L916 128L919 102L922 128L935 128L939 68L960 68L960 56L981 56L981 68L1003 68L1010 141L1075 141L1076 161L1130 161L1132 200L1132 169L1166 169L1171 92L1182 92L1185 69L1188 92L1199 92L1204 200L1204 43L1216 43L1219 25L1222 43L1234 43L1239 73L1262 73L1262 61L1285 61L1285 73L1308 73L1315 42L1344 42L1347 26L1350 42L1380 42L1381 200L1381 37L1414 37L1421 155L1441 155L1441 143L1461 143L1461 155L1481 155L1481 99L1551 99L1553 47L1591 47L1594 144L1662 144L1600 200ZM1040 200C1030 140 1028 80 1050 22L1058 30C1046 80 1052 140 1066 200ZM1150 200C1164 140 1170 80 1158 30L1166 22C1188 80 1186 140 1176 200Z" />
          </svg>
        </div>
        <div className="wrap stats__grid">
          {stats.map((x, i) => (
            <div key={i} className="stat rv" style={i ? { "--d": `${i * 0.12}s` } : undefined}>
              <span className="stat__num" dir="ltr" data-count={x.value} data-prefix={x.prefix || undefined}>
                {x.prefix}
                {x.value}
              </span>
              <span className="stat__label">{x.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sec services" id="services" aria-labelledby="srvTitle">
        <div className="services__bg" aria-hidden="true">
          <div className="services__bg-in">
            <img src="/img/services.webp" alt="" decoding="async" loading="lazy" />
          </div>
        </div>
        <div className="wrap services__grid">
          <div className="services__head">
            <p className="eyebrow rv">{T("srv.eyebrow")}</p>
            <h2 className="rv" id="srvTitle">
              {T("srv.title")}
            </h2>
            <p className="services__lead rv">{T("srv.lead")}</p>
            <p className="sindex__label rv">{T("srv.focus")}</p>
            <ul className="sindex rv" id="sindex">
              {services.map((x, i) => (
                <li key={i} className={i === 0 ? "is-active" : undefined}>
                  <button type="button" data-card={i}>
                    <span>{x.title}</span>
                    <i />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="slist">
            {services.map((x, i) => (
              <article key={i} className="service rv">
                <div className="service__top">
                  <span className="service__ic">
                    <Ic id={SERVICES[i % SERVICES.length][1]} />
                  </span>
                </div>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
                {(x.tags.length > 0 || (i === 2 && !site.services)) && (
                  <div className="partners">
                    {(x.tags.length ? x.tags : partnerNames).map((name) => (
                      <span key={name}>{name}</span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaStrip locale={locale} id="ctaTitle" />

      <section className="sec contact" id="contact" aria-labelledby="ctTitle">
        <div className="wrap contact__grid">
          <div className="contact__info">
            <p className="eyebrow rv">{T("ct.eyebrow")}</p>
            <h2 className="rv" id="ctTitle">
              {T("ct.title")}
            </h2>
            <p className="rv">{T("ct.lead")}</p>
            <ul className="cinfo rv">
              <li>
                <span className="cinfo__ic">
                  <Ic id="i-phone" />
                </span>
                <span>
                  <span className="k">{T("ct.phone")}</span>
                  <a className="v" href={`tel:${site.phoneTel}`} dir="ltr">
                    {site.phone}
                  </a>
                </span>
                <button className="copy" type="button" data-copy={site.phoneTel} aria-label={A("aria.copyPhone")}>
                  <Ic id="i-copy" />
                  <span className="copy__tip" aria-live="polite" />
                </button>
              </li>
              <li>
                <span className="cinfo__ic">
                  <Ic id="i-mail" />
                </span>
                <span>
                  <span className="k">{T("ct.email")}</span>
                  <a className="v" href={`mailto:${site.email}`} dir="ltr">
                    {site.email}
                  </a>
                </span>
                <button className="copy" type="button" data-copy={site.email} aria-label={A("aria.copyEmail")}>
                  <Ic id="i-copy" />
                  <span className="copy__tip" aria-live="polite" />
                </button>
              </li>
              <li>
                <span className="cinfo__ic">
                  <Ic id="i-pin" />
                </span>
                <span>
                  <span className="k">{T("ct.office")}</span>
                  <span className="v">{T("ct.officeV")}</span>
                </span>
              </li>
              <li>
                <span className="cinfo__ic">
                  <Ic id="i-clock" />
                </span>
                <span>
                  <span className="k">{T("ct.hours")}</span>
                  <span className="v">{T("ct.hoursV")}</span>
                </span>
              </li>
            </ul>
            <a className="btn btn--line rv" href={site.linksPage} target="_blank" rel="noopener">
              <Ic id="i-link" />
              <span>{T("ct.links")}</span>
              <Ic id="i-ext" className="ic ic-dir" />
            </a>
          </div>
          <ContactForm locale={locale} />
        </div>
      </section>
    </div>
  );
}
