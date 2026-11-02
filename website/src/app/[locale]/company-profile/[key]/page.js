import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { DocForm } from "@/components/site/doc-form";
import { Ic } from "@/components/site/icons";
import { routing } from "@/i18n/routing";
import { href } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";

export async function generateStaticParams() {
  const { docs } = await getTexts("en");
  return routing.locales.flatMap((locale) => docs.map((d) => ({ locale, key: d.key })));
}

export async function generateMetadata({ params }) {
  const { locale, key } = await params;
  const d = (await getTexts(locale)).docs.find((x) => x.key === key);
  if (!d) return {};
  return pageMetadata(locale, `/company-profile/${key}`, { title: d.title, description: d.desc });
}

export default async function DocumentPage({ params }) {
  const { locale, key } = await params;
  setRequestLocale(locale);
  const d = (await getTexts(locale)).docs.find((x) => x.key === key);
  if (!d) notFound();
  const { T, M } = await getTexts(locale);
  return (
    <div className="view" id="view-doc">
      <section className="phead doc-page" aria-labelledby="docTitle">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <a href={href(locale, "profile")}>{T("doc.back")}</a>
            <span aria-hidden="true">/</span>
            <span>{d.title}</span>
          </nav>
          <div className="doc-grid">
            <div className="doc-info">
              <p className="eyebrow">{T("doc.eyebrow")}</p>
              <h1 className="doc-title" id="docTitle">
                {d.title}
              </h1>
              <p className="doc-meta" dir="ltr">
                <span className="doc-badge doc-badge--inline">{d.type}</span>
                <span>{`${d.size}${d.pages ? ` · ${d.pages} ${M("pages")}` : ""}`}</span>
              </p>
              <p className="doc-lead">{T("doc.lead")}</p>
              <figure className="doc-preview">
                {d.cover ? (
                  <img src={d.cover} alt="" />
                ) : (
                  <span className="doc-preview__file">
                    <Ic id="i-doc" />
                  </span>
                )}
              </figure>
            </div>
            <DocForm locale={locale} docKey={d.key} />
          </div>
        </div>
      </section>
    </div>
  );
}
