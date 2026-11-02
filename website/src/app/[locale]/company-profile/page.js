import { setRequestLocale } from "next-intl/server";
import { Crumbs } from "@/components/site/chrome";
import { Ic } from "@/components/site/icons";
import { docHref } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { T } = await getTexts(locale);
  return pageMetadata(locale, "/company-profile", { title: T("cp.title"), description: T("cp.lead"), image: "/img/cover.webp" });
}

export default async function CompanyProfilePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { T, M, docs } = await getTexts(locale);
  return (
    <div className="view" id="view-profile">
      <section className="phead" aria-labelledby="cpTitle">
        <div className="wrap">
          <Crumbs locale={locale}>
            <span aria-hidden="true">/</span>
            <span>{T("nav.profile")}</span>
          </Crumbs>
          <div className="blog-head">
            <div>
              <p className="eyebrow rv">{T("cp.eyebrow")}</p>
              <h1 className="blog-title rv" id="cpTitle">
                {T("cp.title")}
              </h1>
            </div>
            <p className="blog-lead rv">{T("cp.lead")}</p>
          </div>
        </div>
      </section>
      <section className="cp-list">
        <div className="wrap">
          <div className="docs">
            {docs.map((d, i) => (
              <article key={d.key} className="doc-card rv" style={i ? { "--d": `.${i}s` } : undefined}>
                <a className="doc-card__link" href={docHref(locale, d.key)}>
                  {d.cover ? (
                    <span className="doc-card__cover rv-clip">
                      <img src={d.cover} alt="" width="1200" height="675" decoding="async" loading="lazy" />
                      <span className="doc-badge">{d.type}</span>
                    </span>
                  ) : (
                    <span className="doc-card__cover doc-card__cover--file rv-clip">
                      <Ic id="i-doc" />
                      <span className="doc-badge">{d.type}</span>
                    </span>
                  )}
                  <span className="doc-card__body">
                    <span className="doc-card__meta" dir="ltr">
                      <span>{[d.type, d.size, d.pages ? `${d.pages} ${M("pages")}` : ""].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="doc-card__title">{d.title}</span>
                    <span className="doc-card__desc">{d.desc}</span>
                    <span className="doc-card__actions">
                      <span className="btn btn--solid btn--sm">
                        <span>{T("cp.dl")}</span>
                      </span>
                      <span className="doc-card__round" aria-hidden="true">
                        <Ic id="i-down" />
                      </span>
                    </span>
                  </span>
                </a>
              </article>
            ))}
          </div>
          <p className="cp-sign rv">{T("cp.sign")}</p>
        </div>
      </section>
    </div>
  );
}
