import { setRequestLocale } from "next-intl/server";
import { Crumbs, CtaStrip, FeatureList } from "@/components/site/chrome";
import { ProjectGallery } from "@/components/site/gallery";
import { Ic } from "@/components/site/icons";
import { href } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { T } = await getTexts(locale);
  return pageMetadata(locale, "/project", { title: T("feat.title"), description: T("feat.p"), image: "/img/promenade.webp" });
}

export default async function ProjectPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { T, ALT } = await getTexts(locale);

  return (
    <div className="view" id="view-project">
      <section className="phead" aria-labelledby="projTitle">
        <div className="wrap">
          <Crumbs locale={locale}>
            <span aria-hidden="true">/</span>
            <span>{T("nav.project")}</span>
          </Crumbs>
          <div className="phead__grid">
            <div>
              <p className="eyebrow rv">
                <span>{T("feat.eyebrow")}</span>&nbsp;·&nbsp;<span>{T("feat.tag")}</span>
              </p>
              <h1 className="phead__title rv" id="projTitle">
                {T("feat.title")}
              </h1>
              <p className="tagline rv">{T("feat.tagline")}</p>
            </div>
            <div className="phead__side rv" style={{ "--d": ".15s" }}>
              <p>{T("feat.p")}</p>
              <a className="btn btn--solid" href={href(locale, "contact")}>
                <span>{T("pj.contact")}</span>
                <Ic id="i-arrow" className="ic ic-dir" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="pshow">
        <div className="wrap">
          <div className="pimage rv-clip">
            <div className="pimage__in" id="projImg">
              <img src="/img/promenade.webp" alt={ALT("alt.promenade")} width="1600" height="900" decoding="async" />
            </div>
          </div>
          <FeatureList T={T} className="features features--strip rv" />
        </div>
      </section>

      <section className="sec pabout" id="project-about" aria-labelledby="paTitle">
        <div className="wrap pabout__grid">
          <div className="pabout__head">
            <p className="eyebrow rv">{T("pa.eyebrow")}</p>
            <h2 className="rv" id="paTitle">
              {T("pa.title")}
            </h2>
          </div>
          <div className="pabout__text">
            <p className="lead-p rv">{T("pa.p")}</p>
          </div>
        </div>
      </section>

      <section className="sec gallery-sec" id="gallery" aria-labelledby="glTitle">
        <div className="wrap">
          <div className="gal-head">
            <div>
              <p className="eyebrow rv">{T("gl.eyebrow")}</p>
              <h2 className="rv" id="glTitle">
                {T("gl.title")}
              </h2>
            </div>
            <p className="gal-hint rv">{T("gl.hint")}</p>
          </div>
          <ProjectGallery locale={locale} />
        </div>
      </section>

      <CtaStrip locale={locale} id="ctaTitle2" />
    </div>
  );
}
