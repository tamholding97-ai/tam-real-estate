import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { DocForm } from "@/components/site/doc-form";
import { Ic } from "@/components/site/icons";
import { DOCS, IMG, findDoc } from "@/content/site";
import { routing } from "@/i18n/routing";
import { href } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { texts } from "@/lib/text";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => DOCS.map((d) => ({ locale, key: d.key })));
}

export async function generateMetadata({ params }) {
  const { locale, key } = await params;
  const d = findDoc(key);
  if (!d) return {};
  const { T } = texts(locale);
  return pageMetadata(locale, `/company-profile/${key}`, { title: T(`${d.t}.title`), description: T(`${d.t}.desc`) });
}

export default async function DocumentPage({ params }) {
  const { locale, key } = await params;
  setRequestLocale(locale);
  const d = findDoc(key);
  if (!d) notFound();
  const { T, M } = texts(locale);
  return (
    <div className="view" id="view-doc">
      <section className="phead doc-page" aria-labelledby="docTitle">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <a href={href(locale, "profile")}>{T("doc.back")}</a>
            <span aria-hidden="true">/</span>
            <span>{T(`${d.t}.title`)}</span>
          </nav>
          <div className="doc-grid">
            <div className="doc-info">
              <p className="eyebrow">{T("doc.eyebrow")}</p>
              <h1 className="doc-title" id="docTitle">
                {T(`${d.t}.title`)}
              </h1>
              <p className="doc-meta" dir="ltr">
                <span className="doc-badge doc-badge--inline">{d.type}</span>
                <span>{`${d.size}${d.pages ? ` · ${d.pages} ${M("pages")}` : ""}`}</span>
              </p>
              <p className="doc-lead">{T("doc.lead")}</p>
              <figure className="doc-preview">
                {d.cover ? (
                  <img src={IMG[d.cover]} alt="" />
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
