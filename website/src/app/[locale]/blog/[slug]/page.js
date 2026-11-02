import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ShareArticle } from "@/components/site/blog";
import { Ic } from "@/components/site/icons";
import { routing } from "@/i18n/routing";
import { href, postHref } from "@/lib/paths";
import { pageMetadata, urlOf } from "@/lib/seo";
import { plain } from "@/lib/text";
import { getTexts } from "@/lib/content";

// The articles shown now; one added later is built on its first visit
export async function generateStaticParams() {
  const { posts } = await getTexts("en");
  return routing.locales.flatMap((locale) => posts.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const p = (await getTexts(locale)).posts.find((x) => x.slug === slug);
  if (!p) return {};
  return pageMetadata(locale, `/blog/${slug}`, { title: plain(p.title), description: p.excerpt, image: p.cover });
}

/** The article's body with its first and last paragraphs styled and an id on each heading (the table of contents) */
function prepare(html) {
  let h = 0;
  const headings = [];
  let out = html.replace(/<h3>([\s\S]*?)<\/h3>/g, (m, text) => {
    const id = `art-s${h++}`;
    headings.push({ id, text: plain(text) });
    return `<h3 id="${id}">${text}</h3>`;
  });
  const ps = out.match(/<p>/g)?.length ?? 0;
  let n = 0;
  out = out.replace(/<p>/g, () => {
    n++;
    return n === 1 ? '<p class="art-lead">' : n === ps && ps > 1 ? '<p class="art-close">' : "<p>";
  });
  return { body: out, headings };
}

export default async function ArticlePage({ params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const { T, posts } = await getTexts(locale);
  const post = posts.find((x) => x.slug === slug);
  if (!post) notFound();
  const { body, headings } = prepare(post.html);
  const title = plain(post.title);

  return (
    <div className="view" id="view-article">
      <article className="art" id="art" aria-labelledby="artTitle">
        <header className="art-head">
          <div className="wrap">
            <div className="art-head__in">
              <a className="art-back" href={href(locale, "blog")}>
                <Ic id="i-arrow" className="ic ic-back" />
                <span>{T("art.all")}</span>
              </a>
              <p className="art-cat">{post.cat}</p>
              <h1 className="art-title" id="artTitle">
                <span dangerouslySetInnerHTML={{ __html: post.title }} />
              </h1>
              <p className="art-dek">{post.excerpt}</p>
              <div className="art-byline">
                <span className="art-avatar">
                  <img src="/img/logo.webp" alt="" width="440" height="252" />
                </span>
                <span className="art-byline__t">
                  <strong>TAM Real Estate</strong>
                  <small>
                    <span>{T("art.team")}</span> · <span>{post.read}</span>
                  </small>
                </span>
              </div>
            </div>
          </div>
        </header>
        <figure className="wrap art-hero">
          <div className="art-hero__in">
            <img src={post.cover} alt="" decoding="async" />
          </div>
        </figure>
        <div className="wrap">
          <div className="art-grid">
            <aside className="art-aside">
              {headings.length > 0 && (
                <nav className="art-toc" aria-labelledby="artTocH">
                  <p className="art-aside__h" id="artTocH">
                    {T("art.toc")}
                  </p>
                  <ol>
                    {headings.map((h) => (
                      <li key={h.id}>
                        <a href={`${postHref(locale, slug)}#${h.id}`}>{h.text}</a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
              <ShareArticle locale={locale} title={title} url={urlOf(locale, `/blog/${slug}`)} />
            </aside>
            <div className="art-body" dangerouslySetInnerHTML={{ __html: body }} />
          </div>
        </div>
        <div className="wrap">
          <div className="art-sign">
            <div className="art-sign__who">
              <img src="/img/logo.webp" alt="TAM Real Estate" width="440" height="252" loading="lazy" />
              <span>
                <strong>TAM Real Estate</strong>
                <small>{T("about.motto")}</small>
              </span>
            </div>
            <div className="art-sign__cta">
              <p>{T("bl.ctaText")}</p>
              <a className="btn btn--solid" href={href(locale, "contact")}>
                <span>{T("cta.btn")}</span>
                <Ic id="i-arrow" className="ic ic-dir" />
              </a>
            </div>
          </div>
        </div>
        <section className="wrap art-more" aria-labelledby="artMoreH">
          <div className="art-more__head">
            <h2 id="artMoreH">{T("art.more")}</h2>
            <a className="art-more__all" href={href(locale, "blog")}>
              <span>{T("art.all")}</span>
              <Ic id="i-arrow" className="ic ic-dir" />
            </a>
          </div>
          <ul className="art-list">
            {posts.filter((p) => p.slug !== slug).slice(0, 3).map((p) => (
              <li key={p.slug} className="art-item">
                <a href={postHref(locale, p.slug)}>
                  <span className="art-item__img">
                    <img src={p.cover} alt="" decoding="async" loading="lazy" />
                  </span>
                  <span className="art-item__t">
                    <small>{p.cat}</small>
                    <strong dangerouslySetInnerHTML={{ __html: p.title }} />
                    <span>{p.excerpt}</span>
                  </span>
                  <span className="art-item__go" aria-hidden="true">
                    <Ic id="i-arrow" className="ic ic-dir" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
