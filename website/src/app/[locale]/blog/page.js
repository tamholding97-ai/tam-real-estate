import { setRequestLocale } from "next-intl/server";
import { BlogList } from "@/components/site/blog";
import { Crumbs, CtaStrip } from "@/components/site/chrome";
import { pageMetadata } from "@/lib/seo";
import { getTexts } from "@/lib/content";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { T } = await getTexts(locale);
  return pageMetadata(locale, "/blog", { title: T("bl.title"), description: T("bl.lead") });
}

export default async function BlogPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { T } = await getTexts(locale);
  return (
    <div className="view" id="view-blog">
      <section className="phead" aria-labelledby="blogTitle">
        <div className="wrap">
          <Crumbs locale={locale}>
            <span aria-hidden="true">/</span>
            <span>{T("nav.blog")}</span>
          </Crumbs>
          <div className="blog-head">
            <div>
              <p className="eyebrow rv">{T("bl.eyebrow")}</p>
              <h1 className="blog-title rv" id="blogTitle">
                {T("bl.title")}
              </h1>
            </div>
            <p className="blog-lead rv">{T("bl.lead")}</p>
          </div>
        </div>
      </section>
      <section className="blog-list">
        <div className="wrap">
          <BlogList locale={locale} />
        </div>
      </section>
      <CtaStrip locale={locale} id="ctaTitle3" />
    </div>
  );
}
